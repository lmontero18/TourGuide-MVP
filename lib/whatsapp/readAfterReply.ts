import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Logger } from '@/lib/logger'
import { markAsRead } from './client'
import { getMessagingToken } from './token'

// Marca leido en WhatsApp lo que el bot ya contesto. Con coexistencia, leido
// tambien quita el aviso de mensaje nuevo en el celular de la agencia, asi que
// solo se llama cuando el bot respondio y sigue a cargo. Si no contesto o paso
// el chat al equipo, queda sin leer (Arenal, 30/12). Marcar el ultimo mensaje
// marca tambien los anteriores. No critico: nunca lanza.
export async function markReadAfterReply(
  service: SupabaseClient,
  orgId: string,
  conversationId: string,
  log: Logger
): Promise<void> {
  try {
    const token = getMessagingToken()
    if (!token) return
    // Se vuelve a mirar: una persona pudo tomar el chat mientras tanto.
    const [{ data: conv }, { data: last }, { data: wa }] = await Promise.all([
      service.from('conversations').select('bot_active').eq('id', conversationId).maybeSingle(),
      service
        .from('messages')
        .select('wa_message_id')
        .eq('conversation_id', conversationId)
        .eq('role', 'user')
        .not('wa_message_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      service.from('whatsapp_accounts').select('phone_number_id').eq('org_id', orgId).maybeSingle(),
    ])
    if (!conv?.bot_active || !last?.wa_message_id || !wa) return
    await markAsRead(wa.phone_number_id, token, last.wa_message_id)
  } catch (error) {
    // Un fallo sostenido delata token vencido: dejar rastro.
    log.warn('markAsRead failed', { error })
  }
}
