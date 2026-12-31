// Mensajes del cliente que no piden respuesta: se guardan como marcador entre
// corchetes y ni el bot ni el cron de "sin respuesta" los toman como pregunta.
//   [video], [reaction]      → tipo sin contenido para el bot
//   [reaction] 👍            → reaccion con su emoji (CODE-193)
//   [reaction_removed]       → el cliente quito su reaccion
// Pure: se usa en el webhook, el cron y el chat (cliente).
const BARE = /^\[[a-z_]+\]$/
const REACTION_PREFIX = '[reaction] '

export function isPlaceholder(content: string): boolean {
  return BARE.test(content) || content.startsWith(REACTION_PREFIX)
}

export function reactionContent(emoji: string | undefined | null): string {
  const e = (emoji ?? '').trim().slice(0, 32)
  return e ? `${REACTION_PREFIX}${e}` : '[reaction_removed]'
}

// Para mostrar en el chat. null = no es una reaccion.
export function parseReaction(content: string): { emoji: string | null; removed: boolean } | null {
  if (content === '[reaction_removed]') return { emoji: null, removed: true }
  if (content === '[reaction]') return { emoji: null, removed: false }
  if (content.startsWith(REACTION_PREFIX)) return { emoji: content.slice(REACTION_PREFIX.length), removed: false }
  return null
}

// Producto del catalogo, botones o lista que la agencia mando desde el celular y
// que Meta entrega sin texto. Visto en Arenal el 30/12: mandaron su catalogo y
// el panel mostro 11 burbujas "[interactive]" seguidas.
export function isInteractive(content: string): boolean {
  return content === '[interactive]'
}

// Junta los interactivos seguidos del mismo lado, minuto y estado en un solo item
// con `count`. El resto pasa igual, con count 1.
export function groupInteractive<T extends { content: string; role: string; createdAt: string; delivery: string | null }>(
  items: T[]
): (T & { count: number })[] {
  const out: (T & { count: number })[] = []
  for (const item of items) {
    const prev = out.at(-1)
    if (
      prev &&
      isInteractive(item.content) &&
      isInteractive(prev.content) &&
      prev.role === item.role &&
      prev.createdAt === item.createdAt &&
      prev.delivery === item.delivery
    ) {
      prev.count++
    } else {
      out.push({ ...item, count: 1 })
    }
  }
  return out
}

// Contacto compartido (sharedContactText en historyParse.ts):
// "[Contacto: Olger · +506 8389 3336, Ana]" -> [{ name, phone }]. null = no es
// un contacto. "[Contacto]" (sin datos) -> [].
export interface SharedContact {
  name: string | null
  phone: string | null
}

const CONTACT = /^\[Contacto(?:: ([^\n]+))?\]$/

export function parseSharedContacts(content: string): SharedContact[] | null {
  const match = CONTACT.exec(content)
  if (!match) return null
  if (!match[1]) return []
  return match[1].split(', ').map((part) => {
    const [first, second] = part.split(' · ')
    if (second !== undefined) return { name: first.trim() || null, phone: second.trim() || null }
    const phoneOnly = /^\+?[\d\s()-]{6,}$/.test(first.trim())
    return phoneOnly ? { name: null, phone: first.trim() } : { name: first.trim() || null, phone: null }
  })
}
