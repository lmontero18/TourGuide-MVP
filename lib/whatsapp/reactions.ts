import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Logger } from '@/lib/logger'

const COLUMN = { client: 'client_reaction', agent: 'agent_reaction' } as const

// Reaccion que llega de WhatsApp: del cliente (webhook) o de la agencia desde
// el celular (eco). Se guarda sobre el mensaje al que reacciono; sin emoji, la
// quito. false = ese mensaje no esta en la org (o es del bot y se guardo sin
// wamid): quien llama lo muestra como antes.
export async function applyReaction(
  service: SupabaseClient,
  orgId: string,
  side: keyof typeof COLUMN,
  reaction: { message_id?: string; emoji?: string } | undefined,
  log: Logger
): Promise<boolean> {
  const wamid = reaction?.message_id
  if (!wamid) return false
  const { data: message, error } = await service
    .from('messages')
    .select('id, conversations!inner(org_id)')
    .eq('wa_message_id', wamid)
    .eq('conversations.org_id', orgId)
    .maybeSingle()
  if (error) log.error('reaction lookup failed', { error, wamid })
  if (!message) return false

  const { error: updateError } = await service
    .from('messages')
    .update({ [COLUMN[side]]: reaction.emoji?.trim() || null })
    .eq('id', message.id)
  if (updateError) log.error('reaction update failed', { error: updateError, wamid })
  return !updateError
}
