import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import { esc, layout, p, toText } from '@/lib/email/layout'
import { appUrl } from '@/lib/email/notify'
import { sendEmail } from '@/lib/email/resend'
import type { Logger } from '@/lib/logger'
import type { BotConfig } from '@/types'
import { findEmail, type WebLang } from './config'
import { webChatOrg } from './org'
import { createSession } from './session'

// El visitante cerro la pagina: la respuesta del equipo le llega por correo, con
// un boton que lo devuelve a su mismo chat.

// Espera para saber si la vio en la pagina: un chat abierto se anota cada 20 s
// y consulta cada 12 (touchSession, useWebChat).
const WAIT_MS = 40_000
const MAX_MESSAGES = 10

const TEXTS: Record<WebLang, {
  subject: (agency: string) => string
  title: (agency: string) => string
  cta: string
  reply: string
  noReply: string
  footer: (agency: string) => string
}> = {
  es: {
    subject: (a) => `${a} respondió tu mensaje`,
    title: (a) => `${a} te respondió`,
    cta: 'Seguir la conversación',
    reply: 'También puedes contestar este correo.',
    noReply: 'Para contestar, usa el botón: este correo no recibe respuestas.',
    footer: (a) => `Recibes este correo porque escribiste en el chat de la página de ${a}.`,
  },
  en: {
    subject: (a) => `${a} replied to your message`,
    title: (a) => `${a} replied to you`,
    cta: 'Continue the conversation',
    reply: 'You can also reply to this email.',
    noReply: 'To answer, use the button: this email address does not receive replies.',
    footer: (a) => `You received this email because you wrote in the chat on ${a}’s website.`,
  },
}

// El correo que dejo: el de la ficha (el equipo lo puede corregir) o, si la IA
// todavia no la actualizo, el ultimo que escribio en el chat.
export async function visitorEmail(service: SupabaseClient, conversationId: string): Promise<string | null> {
  const { data: lead } = await service
    .from('leads')
    .select('metadata')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  const fromLead = findEmail((lead?.metadata as { email?: string | null } | null)?.email)
  if (fromLead) return fromLead
  const { data } = await service
    .from('messages')
    .select('content')
    .eq('conversation_id', conversationId)
    .eq('role', 'user')
    .ilike('content', '%@%')
    .order('created_at', { ascending: false })
    .limit(5)
  return (data ?? []).map((m) => findEmail(m.content)).find(Boolean) ?? null
}

// Corre en after() con cada mensaje del equipo. Si manda varios seguidos, solo
// sigue la llamada del ultimo y salen juntos en un correo. Nunca lanza.
export async function emailTeamReply(
  service: SupabaseClient,
  input: { orgId: string; conversationId: string; messageId: string },
  log: Logger
): Promise<void> {
  const { orgId, conversationId } = input
  try {
    await new Promise((resolve) => setTimeout(resolve, WAIT_MS))
    const [{ data: sessions }, { data: recent }] = await Promise.all([
      service
        .from('web_chat_sessions')
        .select('contact_id, lang, source, last_seen_at, created_at')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false }),
      service
        .from('messages')
        .select('id, content, created_at')
        .eq('conversation_id', conversationId)
        .eq('role', 'agent')
        .order('created_at', { ascending: false })
        .limit(MAX_MESSAGES),
    ])
    if (!sessions?.length || recent?.[0]?.id !== input.messageId) return

    const time = (at: string | null) => (at ? Date.parse(at) : 0)
    const seenAt = Math.max(...sessions.map((s) => time(s.last_seen_at)))
    const emailedAt = Math.max(0, ...sessions.filter((s) => s.source === 'email').map((s) => time(s.created_at)))
    const unseen = recent.filter((m) => time(m.created_at) > Math.max(seenAt, emailedAt)).reverse()
    if (unseen.length === 0) return

    const to = await visitorEmail(service, conversationId)
    if (!to) return
    const { data: org } = await service.from('organizations').select('slug, bot_config').eq('id', orgId).single()
    const chat = org && (await webChatOrg(service, org.slug))
    if (!org || !chat) return

    const lang: WebLang = sessions[0].lang === 'en' ? 'en' : 'es'
    const { token } = await createSession(service, {
      orgId,
      conversationId,
      contactId: sessions[0].contact_id,
      lang,
      source: 'email',
    })
    const t = TEXTS[lang]
    const { name, color, ink } = chat.config
    const replyTo = (org.bot_config as BotConfig | null)?.web_chat?.reply_email
    const url = `${appUrl()}/web-chat/${org.slug}?lang=${lang}#t=${token}`
    const quote = (text: string) =>
      `<div style="background:#f5f7fb;border-radius:10px;padding:12px 14px;margin:0 0 10px;color:#17211b;font-size:15px;line-height:1.5">${esc(text).replace(/\n/g, '<br>')}</div>`
    const html = layout({
      title: esc(t.title(name)),
      body: unseen.map((m) => quote(m.content)).join('') + p(replyTo ? t.reply : t.noReply),
      cta: { label: t.cta, url },
      footer: esc(t.footer(name)),
      brand: { name, color, ink },
    })
    const sent = await sendEmail({
      to,
      subject: t.subject(name),
      html,
      text: `${toText(html)}\n\n${t.cta}: ${url}`,
      fromName: name,
      replyTo,
    })
    if (!sent) throw new Error('web chat reply email not sent')
    log.info('team reply emailed to web visitor', { org_id: orgId, conversation_id: conversationId, messages: unseen.length })
  } catch (error) {
    log.error('emailTeamReply failed', { error, org_id: orgId, conversation_id: conversationId })
    Sentry.captureException(error, {
      tags: { route: 'webchat/emailReply', org_id: orgId },
      extra: { conversation_id: conversationId },
    })
  }
}
