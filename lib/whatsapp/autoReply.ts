import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  AUTO_REPLY_AFTER_MS,
  AUTO_REPLY_BEFORE_MS,
  AUTO_REPLY_MIN_REPEATS,
  AUTO_REPLY_QUIET_MS,
  autoReplyCandidate,
  nearCustomerMessage,
  quietBefore,
} from './autoReplyRule'

// Respuesta automatica de la app WhatsApp Business (flag appAutoReplies).
// Visto en Cocos Tours el 10/12: la app tenia prendido "Gracias por
// comunicarte con Cocos Tours...". Ese mensaje llega por coexistencia como si
// el dueño hubiera escrito a mano, y el eco pausaba el bot: el cliente nuevo
// recibia el saludo de la app y despues nadie le contestaba.
// Las reglas y los datos que las respaldan estan en autoReplyRule.ts.

const REPEAT_LOOKBACK_DAYS = 60
// El mensaje del cliente puede guardarse despues del eco (ver
// AUTO_REPLY_BEFORE_MS): se vuelve a mirar en estos momentos.
const RECHECK_AFTER_MS = [5_000, 12_000, 15_000]

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function messageTimes(
  service: SupabaseClient,
  conversationId: string,
  role: 'user' | 'agent',
  fromMs: number,
  toMs: number
): Promise<number[]> {
  const { data, error } = await service
    .from('messages')
    .select('created_at')
    .eq('conversation_id', conversationId)
    .eq('role', role)
    .gte('created_at', new Date(fromMs).toISOString())
    .lte('created_at', new Date(toMs).toISOString())
    .limit(10)
  if (error) throw new Error(`auto-reply ${role} lookup failed: ${error.message}`)
  return (data ?? []).map((m) => new Date(m.created_at).getTime())
}

// ¿El mismo texto salio del celular en otras conversaciones de la org?
async function repeatedElsewhere(
  service: SupabaseClient,
  orgId: string,
  conversationId: string,
  content: string
): Promise<boolean> {
  const since = new Date(Date.now() - REPEAT_LOOKBACK_DAYS * 86_400_000).toISOString()
  const { data, error } = await service
    .from('messages')
    .select('conversation_id, conversations!inner(org_id)')
    .eq('conversations.org_id', orgId)
    .eq('role', 'agent')
    .eq('content', content)
    .neq('conversation_id', conversationId)
    .gte('created_at', since)
    .limit(AUTO_REPLY_MIN_REPEATS * 5)
  if (error) throw new Error(`auto-reply repeat lookup failed: ${error.message}`)
  return new Set((data ?? []).map((m) => m.conversation_id)).size >= AUTO_REPLY_MIN_REPEATS
}

// true si el eco es una respuesta automatica de la app: no pausa el bot.
// Se llama antes de guardar el eco. Las consultas mas baratas van primero y
// la espera (si el mensaje del cliente todavia no esta) va al final.
export async function isAppAutoReply(
  service: SupabaseClient,
  orgId: string,
  conversationId: string,
  content: string,
  sentAt: string
): Promise<boolean> {
  if (!autoReplyCandidate(content)) return false
  const echoAtMs = new Date(sentAt).getTime()
  if (!Number.isFinite(echoAtMs)) return false

  const agentBefore = await messageTimes(service, conversationId, 'agent', echoAtMs - AUTO_REPLY_QUIET_MS, echoAtMs)
  if (!quietBefore(echoAtMs, agentBefore)) return false
  if (!(await repeatedElsewhere(service, orgId, conversationId, content))) return false

  const customerNear = () =>
    messageTimes(service, conversationId, 'user', echoAtMs - AUTO_REPLY_AFTER_MS, echoAtMs + AUTO_REPLY_BEFORE_MS)
  if (nearCustomerMessage(echoAtMs, await customerNear())) return true
  for (const wait of RECHECK_AFTER_MS) {
    await sleep(wait)
    if (nearCustomerMessage(echoAtMs, await customerNear())) return true
  }
  return false
}
