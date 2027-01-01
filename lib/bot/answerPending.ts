import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import type { Logger } from '@/lib/logger'
import { orgHasFeature } from '@/lib/features'
import { isBusinessContact } from '@/lib/contacts/business'
import { isPlaceholder } from '@/lib/whatsapp/placeholders'
import { answerWebChat } from '@/lib/webchat/bot'
import { WEB_CHANNEL } from '@/lib/webchat/config'
import { conversationLang } from '@/lib/webchat/session'
import { askBot } from './askBot'
import { mediaNoteFor, pendingFromCustomer, teamChatNote, type PendingMessage } from './pending'

// Alguien del equipo le devolvio el chat al bot: si el cliente dejo algo sin
// respuesta, el bot lo contesta ahora (en WhatsApp, flag answerOnReturn; en
// el chat web, siempre). Si falla, el cron
// de "sin respuesta" lo pasa al equipo a los 2 min. Nunca lanza.
export async function answerPending(
  service: SupabaseClient,
  orgId: string,
  conversationId: string,
  log: Logger
): Promise<void> {
  try {
    const [{ data: conv }, { data: recent }, { data: wa }] = await Promise.all([
      service
        .from('conversations')
        .select('bot_active, contact_id, contact:contacts(name, phone, kind, channel)')
        .eq('id', conversationId)
        .eq('org_id', orgId)
        .maybeSingle(),
      service
        .from('messages')
        .select('role, content, created_at')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(30),
      service
        .from('whatsapp_accounts')
        .select('phone_number_id')
        .eq('org_id', orgId)
        .eq('status', 'active')
        .maybeSingle(),
    ])
    const contact = conv?.contact as unknown as { name: string | null; phone: string; kind: string; channel: string } | null
    // Se vuelve a mirar bot_active: alguien pudo tomarla de nuevo.
    if (!conv?.bot_active || !contact) return
    if (await isBusinessContact(service, orgId, contact.kind)) return
    if (contact.channel === WEB_CHANNEL) {
      const lang = await conversationLang(service, conversationId)
      await answerWebChat(service, { orgId, conversationId, contactId: conv.contact_id, lang }, log)
      return
    }
    if (!wa || !(await orgHasFeature(service, orgId, 'answerOnReturn'))) return

    const messages = ((recent ?? []) as PendingMessage[]).filter((m) => m.role !== 'user' || !isPlaceholder(m.content))
    const pending = pendingFromCustomer(messages)
    if (pending.length === 0) return

    await askBot(
      service,
      {
        orgId,
        conversationId,
        contactPhone: contact.phone,
        phoneNumberId: wa.phone_number_id,
        contactName: contact.name,
        content: pending.map((m) => m.content).join('\n').slice(0, 8192),
        mediaNote: mediaNoteFor(pending),
        chatNote: teamChatNote(messages),
      },
      log
    )
  } catch (error) {
    log.error('answerPending failed', { error, org_id: orgId, conversation_id: conversationId })
    Sentry.captureException(error, { tags: { route: 'bot/answerPending', org_id: orgId } })
  }
}
