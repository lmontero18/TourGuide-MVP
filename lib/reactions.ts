// Reacciones a un mensaje (flag messageReactions). Pure: chat, API y tests.

// Las mismas seis y en el mismo orden que WhatsApp.
export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const

// WhatsApp rechaza reaccionar a un mensaje de mas de 30 dias.
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

export function isReactable(message: { wa_message_id?: string | null; created_at: string; delivery_status?: string | null }, now = Date.now()): boolean {
  return (
    !!message.wa_message_id &&
    message.delivery_status !== 'failed' &&
    now - new Date(message.created_at).getTime() < MAX_AGE_MS
  )
}

// Un solo emoji: tecla (1️⃣), bandera, o pictograma con tono de piel o combinado
// (👨‍👩‍👧). El texto suelto y dos emojis seguidos no pasan.
const EMOJI = new RegExp(
  '^(?:[0-9#*]\\uFE0F?\\u20E3|\\p{Regional_Indicator}{2}|\\p{Extended_Pictographic}(?:\\p{Emoji_Modifier}|\\uFE0F|[\\u{E0020}-\\u{E007F}]|\\u200D\\p{Extended_Pictographic})*)$',
  'u'
)

export function isEmoji(value: string): boolean {
  return EMOJI.test(value)
}

// Lo que muestra la pastilla: si los dos lados pusieron el mismo, va una vez con un 2.
export function reactionBadge(client: string | null | undefined, agent: string | null | undefined): { emojis: string[]; count: number } {
  const all = [client, agent].filter((e): e is string => !!e)
  return { emojis: [...new Set(all)], count: all.length }
}
