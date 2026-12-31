// Mensajes del cliente que no piden respuesta: se guardan como marcador entre
// corchetes y ni el bot ni el cron de "sin respuesta" los toman como pregunta.
//   [video], [reaction]      → tipo sin contenido para el bot
//   [reaction] 👍            → reaccion con su emoji (CODE-193)
//   [reaction_removed]       → el cliente quito su reaccion
// Pure: se usa en el webhook, el cron y el chat (cliente).
const BARE = /^\[[a-z_]+\]$/
const REACTION_PREFIX = '[reaction] '

export function isPlaceholder(content: string): boolean {
  return BARE.test(content) || content.startsWith(REACTION_PREFIX) || WITH_DETAIL.test(content)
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

// Todo lo que WhatsApp entrega sin un texto para mostrar se guarda como marcador
// en minuscula y el chat lo explica con palabras (dashboard.chat.notices). Un
// tipo nuevo de Meta cae en 'other': nunca se ve el marcador crudo.
//   [product] SKU       → producto del catalogo que mando la agencia (el codigo no se muestra)
//   [interactive]       → producto, botones o lista sin datos
//   [edit] texto nuevo  → edito un mensaje · [revoke] → elimino un mensaje
//   [system] texto      → aviso de WhatsApp (ej. el cliente cambio de numero)
//   [unsupported]       → WhatsApp no lo comparte (encuestas, "ver una vez"...)
const NOTICE_KINDS = ['interactive', 'product', 'edit', 'revoke', 'system', 'unsupported', 'image', 'audio', 'video', 'sticker', 'file'] as const
export type NoticeKind = (typeof NOTICE_KINDS)[number] | 'other'

export interface Notice {
  kind: NoticeKind
  // Lo que se muestra despues de la etiqueta (el texto editado, el aviso).
  text: string | null
}

const WITH_DETAIL = /^\[(product|edit|system)\] ([\s\S]+)$/

export function parseNotice(content: string): Notice | null {
  const detail = WITH_DETAIL.exec(content)
  if (detail) return { kind: detail[1] as NoticeKind, text: detail[1] === 'product' ? null : detail[2] }
  // Foto, audio o documento del historial que Meta no mando (mas de 14 dias).
  if (content === '[Archivo]') return { kind: 'file', text: null }
  if (!BARE.test(content) || parseReaction(content)) return null
  const kind = content.slice(1, -1)
  return { kind: NOTICE_KINDS.find((k) => k === kind) ?? 'other', text: null }
}

// "[Sticker]" o "[Sticker: un perezoso saludando]" (la descripcion es para el
// bot). null = no es un sticker.
export const STICKER_CONTENT = '[Sticker]'
const STICKER = /^\[Sticker(?:: ([\s\S]+))?\]$/

export function parseSticker(content: string): { description: string | null } | null {
  const match = STICKER.exec(content)
  return match ? { description: match[1] ?? null } : null
}

// Frase para el chat, la bandeja y los avisos. `label` traduce "notices.<kind>".
export function noticeText(content: string, label: (kind: NoticeKind, count: number) => string, count = 1): string | null {
  const sticker = parseSticker(content)
  if (sticker) return sticker.description ? `${label('sticker', 1)}: ${sticker.description}` : label('sticker', 1)
  const notice = parseNotice(content)
  if (!notice) return null
  const text = label(notice.kind, count)
  return notice.text ? `${text}: ${notice.text}` : text
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

// Contenido a guardar para los tipos de aviso, igual si lo manda el cliente o la
// agencia desde el celular. null = no es uno de estos tipos.
export function noticeContent(raw: unknown): string | null {
  const m = obj(raw)
  if (m.type === 'revoke') return '[revoke]'
  if (m.type === 'system') {
    const body = str(obj(m.system).body)
    return body ? `[system] ${body}` : '[system]'
  }
  if (m.type === 'edit') {
    // edit.message es el mensaje ya editado: texto, o foto/video/PDF con su texto.
    const edited = obj(obj(m.edit).message)
    const text = str(obj(edited.text).body) || str(obj(edited[str(edited.type)]).caption)
    return text ? `[edit] ${text}` : '[edit]'
  }
  return null
}

// Primer mensaje de un cliente a un numero en coexistencia: Meta a veces manda
// primero un aviso 'unsupported' (error 131060) y segundos despues el mensaje de
// verdad con el MISMO wamid. Visto en Arenal el 31/12: el segundo se descartaba
// por repetido y el panel se quedaba con "WhatsApp no comparte este mensaje".
export const UNSUPPORTED_TYPE = 'unsupported'
export const UNSUPPORTED_CONTENT = '[unsupported]'

export function replacesUnsupported(savedContent: string, incomingType: string): boolean {
  return savedContent === UNSUPPORTED_CONTENT && incomingType !== UNSUPPORTED_TYPE
}

// Para los logs: codigo de Meta (131060 no disponible, 131051 tipo que no existe
// en la API) y el tipo original si lo dice (poll_creation, pin...).
export function unsupportedReason(raw: unknown): { code: number | null; kind: string | null } {
  const m = obj(raw)
  const code = Number(obj(Array.isArray(m.errors) ? m.errors[0] : null).code)
  return { code: Number.isFinite(code) ? code : null, kind: str(obj(m.unsupported).type) || null }
}

// Carrito que el cliente manda desde el catalogo. Meta no manda el nombre de los
// productos, solo su codigo y la cantidad. Con mayuscula: si va al bot.
export function orderContent(raw: unknown): string {
  const order = obj(raw)
  const items = Array.isArray(order.product_items) ? order.product_items : []
  const total = items.reduce<number>((sum, item) => sum + (Number(obj(item).quantity) || 1), 0)
  const head = total ? `[Pedido: ${total} ${total === 1 ? 'producto' : 'productos'} del catálogo]` : '[Pedido]'
  const text = str(order.text)
  return text ? `${head}\n${text}` : head
}

const GROUPED = new Set<NoticeKind>(['interactive', 'product'])

// Arenal mando su catalogo el 30/12 y el panel mostro 11 burbujas iguales: junta
// los productos o interactivos seguidos del mismo lado, minuto y estado en un solo item
// con `count`. El resto pasa igual, con count 1.
export function groupNotices<T extends { content: string; role: string; createdAt: string; delivery: string | null }>(
  items: T[]
): (T & { count: number })[] {
  const out: (T & { count: number })[] = []
  for (const item of items) {
    const prev = out.at(-1)
    const kind = parseNotice(item.content)?.kind
    if (
      prev &&
      kind &&
      GROUPED.has(kind) &&
      parseNotice(prev.content)?.kind === kind &&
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
