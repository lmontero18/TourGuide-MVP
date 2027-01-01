// Limpia la respuesta del modelo antes de mostrarsela al cliente. Copia del
// nodo "Sanitize Reply" de n8n (n8n/workflows/prod.json), que hace lo mismo con
// WhatsApp: si cambia uno, cambiar el otro. La usa el chat web. Puro.

// Razonamiento interno que se filtra (visto en prod: "We must follow developer instructions...")
const LEAK =
  /(developer (message|instructions?)|system (message|prompt)|tool call|transfer_to_human|get_pickup_times|the user (wants|asked|is)|final answer|we must (follow|respond)|I should (respond|reply))/i
const MAX = 1500

// Los links no se tocan: "tourfy.app/es/blog" no es "es o blog".
const URL = /(https?:\/\/\S+|\b[\w-]+(?:\.[\w-]+)+\/\S*)/

/** null = no se puede mandar (vacia, larguisima o con razonamiento interno). */
export function sanitizeReply(reply: string, english: boolean): string | null {
  const text = reply
    .trim()
    .split(URL)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/[ \t]*[—–][ \t]*/g, ', ')
            .replace(/[ \t]*;[ \t]*/g, '. ')
            .replace(/(\p{L})\/(\p{L})/gu, english ? '$1 or $2' : '$1 o $2')
    )
    .join('')
    .replace(/ {2,}/g, ' ')
    .trim()
  return !text || text.length > MAX || LEAK.test(text) ? null : text
}
