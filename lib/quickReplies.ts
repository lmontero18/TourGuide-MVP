// Respuestas rapidas (flag quickReplies): "/" en el campo del chat abre la
// lista, lo que sigue filtra y elegir una reemplaza ese "/..." por el texto.

export interface QuickReply {
  id: string
  name: string
  body: string
}

export const QUICK_REPLY_NAME_MAX = 80
// Tope de un mensaje de texto de WhatsApp.
export const QUICK_REPLY_BODY_MAX = 4096

export interface SlashQuery {
  // Posicion del "/" en el texto.
  start: number
  query: string
}

// El "/" va al principio o despues de un espacio y pegado a lo que se busca:
// "24/7", "y/o", "8 / 10" y los links no abren la lista.
export function slashQuery(value: string): SlashQuery | null {
  const match = /(^|\s)\/(?!\s)([^/\n]*)$/.exec(value)
  if (!match) return null
  return { start: match.index + match[1].length, query: match[2].trim() }
}

function plain(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

// Todas las palabras tienen que estar, en el nombre o en el texto, sin importar
// tildes. Primero las que coinciden por nombre.
export function searchQuickReplies(replies: QuickReply[], query: string): QuickReply[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return replies
  const byName: QuickReply[] = []
  const byBody: QuickReply[] = []
  for (const r of replies) {
    const name = plain(r.name)
    const all = `${name} ${plain(r.body)}`
    if (words.every((w) => name.includes(w))) byName.push(r)
    else if (words.every((w) => all.includes(w))) byBody.push(r)
  }
  return [...byName, ...byBody]
}

// Dato por llenar: XXXX (4 o mas x), como ya lo escriben las agencias.
export function findGap(text: string): { start: number; end: number } | null {
  const match = /(?<![\p{L}\p{N}])x{4,}(?![\p{L}\p{N}])/iu.exec(text)
  return match ? { start: match.index, end: match.index + match[0].length } : null
}
