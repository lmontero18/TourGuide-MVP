import 'server-only'
import { randomInt } from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import type { Logger } from '@/lib/logger'
import type { BotConfig } from '@/types'
import { detectAbuse } from '@/lib/bot/abuse'
import { DEFAULT_TIMEZONE, isOpenNow } from '@/lib/bot/businessHours'
import { resumeBot } from '@/lib/bot/resumeBot'
import { isBusinessContact } from '@/lib/contacts/business'
import { recentAgent } from '@/lib/conversations/recentAgent'
import { hasFeature, type OrgFeatureFlags } from '@/lib/features'
import { ensureOpenLead, refreshLead } from '@/lib/leads/sync'
import { answerWebChat } from './bot'
import { visitorName, WEB_CHANNEL, type WebLang } from './config'
import { createSession, type WebSession } from './session'

// Mensaje de un visitante del chat web: lo mismo que hace el webhook con uno de
// WhatsApp (app/api/webhooks/whatsapp), sin lo que es de Meta. Si cambia como
// se reabre o se pausa una conversacion, cambiarlo en los dos.

// Chats nuevos por agencia y hora. Muy por encima de una pagina con mucha
// visita; frena a quien abre chats en bucle para gastar IA.
const NEW_CHATS_PER_HOUR = 60
// La gente manda varios mensajes cortos seguidos: se contestan juntos. Ademas,
// contestar al instante se siente robot: Luis pidio 5 a 6 s. A esto se suma lo
// que tarda el modelo (unos 2 o 3 s); mientras tanto se ve "Escribiendo...".
const BUFFER_MS = 5500

export async function tooManyNewChats(service: SupabaseClient, orgId: string): Promise<boolean> {
  const { count } = await service
    .from('web_chat_sessions')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', orgId)
    .eq('source', 'page')
    .gte('created_at', new Date(Date.now() - 3_600_000).toISOString())
  return (count ?? 0) >= NEW_CHATS_PER_HOUR
}

// El visitante recien existe en Tourfy cuando escribe: abrir el chat no crea nada.
export async function startWebChat(
  service: SupabaseClient,
  orgId: string,
  lang: WebLang
): Promise<{ token: string; session: WebSession }> {
  const now = new Date().toISOString()
  const { data: contact, error: contactError } = await service
    .from('contacts')
    .insert({ org_id: orgId, channel: WEB_CHANNEL, name: visitorName(randomInt(9000)), last_seen_at: now })
    .select('id')
    .single()
  if (contactError) throw new Error(`web contact insert failed: ${contactError.message}`)

  const { data: conversation, error } = await service
    .from('conversations')
    .insert({ org_id: orgId, contact_id: contact.id, status: 'open', bot_active: true, last_message_at: now })
    .select('id')
    .single()
  if (error) throw new Error(`web conversation insert failed: ${error.message}`)

  return createSession(service, {
    orgId,
    contactId: contact.id,
    conversationId: conversation.id,
    lang,
    source: 'page',
  })
}

// Guarda el mensaje y deja la conversacion abierta. Lo que tarda (bot, ficha)
// va en processWebMessage, despues de responderle al navegador.
export async function saveWebMessage(
  service: SupabaseClient,
  session: WebSession,
  content: string
): Promise<{ id: string; created_at: string }> {
  const now = new Date().toISOString()
  const { data: conversation, error: convError } = await service
    .from('conversations')
    .select('status, bot_active, deleted_at, contact:contacts(kind)')
    .eq('id', session.conversation_id)
    .single()
  if (convError) throw new Error(`web conversation lookup failed: ${convError.message}`)

  const kind = (conversation.contact as unknown as { kind: string } | null)?.kind
  const business = await isBusinessContact(service, session.org_id, kind)
  const closed = conversation.status === 'resolved' || !!conversation.deleted_at
  let change: Record<string, unknown> = {}
  if (closed) {
    // Si alguien del equipo le escribio hace poco, sigue con esa persona.
    const holder = conversation.deleted_at
      ? null
      : await recentAgent(service, session.conversation_id, session.org_id).catch(() => null)
    change = holder
      ? { status: 'open', bot_active: false, assigned_agent_id: holder, deleted_at: null }
      : business
        ? { status: 'pending', bot_active: false, assigned_agent_id: null, deleted_at: null }
        : { status: 'open', bot_active: true, assigned_agent_id: null, deleted_at: null }
  } else if (business && conversation.bot_active) {
    change = { status: 'pending', bot_active: false, assigned_agent_id: null }
  }
  const { error: updateError } = await service
    .from('conversations')
    .update({ ...change, last_message_at: now })
    .eq('id', session.conversation_id)
  if (updateError) throw new Error(`web conversation update failed: ${updateError.message}`)

  const { data: message, error } = await service
    .from('messages')
    .insert({ conversation_id: session.conversation_id, role: 'user', content, from_bot: false, channel: WEB_CHANNEL })
    .select('id, created_at')
    .single()
  if (error) throw new Error(`web message insert failed: ${error.message}`)

  await service.from('contacts').update({ last_seen_at: now }).eq('id', session.contact_id)
  return message
}

// Corre en after(): ya se le respondio al navegador. Nunca lanza.
export async function processWebMessage(
  service: SupabaseClient,
  session: WebSession,
  messageId: string,
  log: Logger
): Promise<void> {
  const conversationId = session.conversation_id
  const orgId = session.org_id
  try {
    const { data: contact } = await service.from('contacts').select('kind').eq('id', session.contact_id).maybeSingle()
    const business = await isBusinessContact(service, orgId, contact?.kind)
    // La tarjeta del lead aparece con el primer mensaje.
    if (!business) {
      await ensureOpenLead(service, { id: conversationId, org_id: orgId, contact_id: session.contact_id }).catch((error) =>
        log.warn('lead sync failed', { error, conversation_id: conversationId })
      )
    }

    await new Promise((resolve) => setTimeout(resolve, BUFFER_MS))
    const { data: newest } = await service
      .from('messages')
      .select('id')
      .eq('conversation_id', conversationId)
      .eq('role', 'user')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    // Siguio escribiendo: lo atiende el ultimo mensaje, con todo junto.
    if (newest?.id !== messageId || business) return

    let active = await botActive(service, conversationId)
    if (!active) {
      await refreshLead(service, conversationId)
      // En pausa y el equipo no lo atiende hace 24 h: vuelve al bot.
      active = !!(await resumeBot(service, orgId, conversationId, log))
    }
    if (active) {
      const brake = await detectAbuse(service, conversationId).catch(() => null)
      if (brake) {
        await waitForTeam(service, conversationId)
        log.warn('bot paused by abuse brake', { reason: brake, conversation_id: conversationId })
        Sentry.captureMessage(`Abuse brake: ${brake}`, {
          level: 'warning',
          tags: { route: 'webchat/inbound', org_id: orgId, reason: brake },
          extra: { conversation_id: conversationId },
        })
        return
      }
    }
    active = await afterHours(service, orgId, conversationId, active)
    if (!active) return
    await answerWebChat(service, { orgId, conversationId, contactId: session.contact_id, lang: session.lang }, log)
  } catch (error) {
    log.error('web message processing failed', { error, conversation_id: conversationId })
    Sentry.captureException(error, { tags: { route: 'webchat/inbound', org_id: orgId } })
  }
}

async function botActive(service: SupabaseClient, conversationId: string): Promise<boolean> {
  const { data } = await service.from('conversations').select('bot_active').eq('id', conversationId).maybeSingle()
  return !!data?.bot_active
}

// Como un traspaso del bot: sale en "Por responder" y dispara los avisos.
async function waitForTeam(service: SupabaseClient, conversationId: string) {
  await service
    .from('conversations')
    .update({ bot_active: false, status: 'pending', assigned_agent_id: null })
    .eq('id', conversationId)
}

// "El bot contesta solo fuera de horario" (flag afterHoursOnly), igual que en el
// webhook: en horario el chat espera al equipo; fuera de horario, uno que quedo
// esperando desde el horario vuelve al bot. Devuelve si contesta el bot.
async function afterHours(
  service: SupabaseClient,
  orgId: string,
  conversationId: string,
  active: boolean
): Promise<boolean> {
  const { data: org } = await service.from('organizations').select('bot_config, is_beta, features').eq('id', orgId).single()
  const cfg = org?.bot_config as BotConfig | null
  if (!cfg?.after_hours_only || !hasFeature(org as OrgFeatureFlags | null, 'afterHoursOnly')) return active
  const openAt = (at?: Date) => {
    try {
      return isOpenNow(cfg.business_hours, cfg.timezone || DEFAULT_TIMEZONE, at)
    } catch {
      return isOpenNow(cfg.business_hours, DEFAULT_TIMEZONE, at)
    }
  }
  if (openAt()) {
    if (active) await waitForTeam(service, conversationId)
    return false
  }
  if (active) return true

  const { data: handoff } = await service
    .from('conversation_events')
    .select('created_at')
    .eq('conversation_id', conversationId)
    .eq('type', 'handoff')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (!handoff || !openAt(new Date(handoff.created_at))) return false
  const { data: back } = await service
    .from('conversations')
    .update({ bot_active: true, status: 'open' })
    .eq('id', conversationId)
    .eq('status', 'pending')
    .is('assigned_agent_id', null)
    .select('id')
    .maybeSingle()
  return !!back
}
