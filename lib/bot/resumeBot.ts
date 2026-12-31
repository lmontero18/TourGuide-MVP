import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Logger } from '@/lib/logger'
import type { BotConfig } from '@/types'
import { hasFeature, type OrgFeatureFlags } from '@/lib/features'
import { isPlaceholder } from '@/lib/whatsapp/placeholders'
import { DEFAULT_TIMEZONE, isOpenNow } from './businessHours'
import { mediaNoteFor, pendingFromCustomer, teamChatNote, teamIsAttending, type PendingMessage } from './pending'

export interface ResumedChat {
  content: string
  mediaNote: string | null
  chatNote: string
}

// El cliente escribio en un chat en pausa y hace 24 h que nadie del equipo le
// escribe ni lo toma, ni el bot lo paso: vuelve al bot (flag resumeBot, decision
// de Luis 31/12). Devuelve lo que el bot tiene que contestar, o null si el chat
// sigue con el equipo. Ante cualquier error sigue con el equipo. Nunca lanza.
export async function resumeBot(
  service: SupabaseClient,
  orgId: string,
  conversationId: string,
  log: Logger
): Promise<ResumedChat | null> {
  try {
    const { data: org } = await service
      .from('organizations')
      .select('bot_config, is_beta, features')
      .eq('id', orgId)
      .maybeSingle()
    const flags = org as OrgFeatureFlags | null
    if (!hasFeature(flags, 'resumeBot')) return null

    // "Bot solo fuera de horario": en horario los chats son del equipo.
    const cfg = org?.bot_config as BotConfig | null
    if (cfg?.after_hours_only && hasFeature(flags, 'afterHoursOnly') && openNow(cfg)) return null

    const [conv, event, agent, recent] = await Promise.all([
      service.from('conversations').select('assigned_agent_id, status').eq('id', conversationId).eq('org_id', orgId).single(),
      service
        .from('conversation_events')
        .select('created_at')
        .eq('conversation_id', conversationId)
        .in('type', ['handoff', 'taken', 'assigned'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      service
        .from('messages')
        .select('created_at')
        .eq('conversation_id', conversationId)
        .eq('role', 'agent')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      service
        .from('messages')
        .select('role, content, created_at')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(30),
    ])
    const failed = conv.error ?? event.error ?? agent.error ?? recent.error
    if (failed) throw new Error(failed.message)
    if (teamIsAttending([event.data?.created_at, agent.data?.created_at])) return null

    const messages = ((recent.data ?? []) as PendingMessage[]).filter((m) => m.role !== 'user' || !isPlaceholder(m.content))
    const pending = pendingFromCustomer(messages)
    if (pending.length === 0) return null

    // Solo si nadie la movio mientras tanto: si alguien la acaba de tomar,
    // cambio de agente o de estado y el bot no se mete.
    const holder = conv.data!.assigned_agent_id
    let update = service
      .from('conversations')
      .update({ bot_active: true, assigned_agent_id: null, status: 'open' })
      .eq('id', conversationId)
      .eq('bot_active', false)
      .eq('status', conv.data!.status)
    update = holder ? update.eq('assigned_agent_id', holder) : update.is('assigned_agent_id', null)
    const { data: back, error } = await update.select('id').maybeSingle()
    if (error) throw new Error(error.message)
    if (!back) return null

    log.info('bot resumed after 24h without the team', { org_id: orgId, conversation_id: conversationId })
    return {
      content: pending.map((m) => m.content).join('\n').slice(0, 8192),
      mediaNote: mediaNoteFor(pending),
      chatNote: teamChatNote(messages),
    }
  } catch (error) {
    log.error('resumeBot failed', { error, org_id: orgId, conversation_id: conversationId })
    return null
  }
}

function openNow(cfg: BotConfig): boolean {
  try {
    return isOpenNow(cfg.business_hours, cfg.timezone || DEFAULT_TIMEZONE)
  } catch {
    return isOpenNow(cfg.business_hours, DEFAULT_TIMEZONE)
  }
}
