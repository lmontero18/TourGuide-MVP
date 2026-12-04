// Saludo inicial y bienvenida de vuelta (flag `botGreeting`, Configuracion >
// Bot). Va al system prompt por mensaje, no al prompt compilado: depende de
// la historia del chat, no de la agencia.

// Desde cuantos dias sin escribir el cliente "vuelve".
export const RETURNING_DAYS = 30
// Mensajes separados por menos que esto son la misma charla (una rafaga del
// cliente y las respuestas del bot).
const SESSION_GAP_MS = 15 * 60_000
const DAY_MS = 86_400_000

export interface ChatMessage {
  role: string
  created_at: string
}

export type GreetingMoment = { kind: 'first' } | { kind: 'returning'; days: number } | null

/**
 * Si este mensaje abre la charla con un cliente nuevo o con uno que vuelve.
 * `recent`: los ultimos mensajes del chat, del mas nuevo al mas viejo, con el
 * del cliente que se esta respondiendo incluido.
 */
export function greetingMoment(recent: ChatMessage[], now: number = Date.now()): GreetingMoment {
  if (recent.length === 0) return null
  // Si en esta misma charla ya contesto alguien (bot o equipo), ya se saludo.
  let newest = now
  for (let i = 0; i < recent.length; i++) {
    const msg = recent[i]
    const at = new Date(msg.created_at).getTime()
    const gap = newest - at
    if (i > 0 && gap >= SESSION_GAP_MS) {
      const days = Math.floor(gap / DAY_MS)
      return days >= RETURNING_DAYS ? { kind: 'returning', days } : null
    }
    if (msg.role !== 'user') return null
    newest = at
  }
  // No hay nada antes de esta charla: es la primera vez que escribe (si la
  // lista vino cortada no se sabe, y no se saluda de mas).
  return recent.length < 30 ? { kind: 'first' } : null
}

function timeAway(days: number): string {
  if (days >= 60) return `unos ${Math.round(days / 30)} meses`
  if (days >= 30) return 'mas de un mes'
  return `${days} dias`
}

export function greetingNote(opts: {
  moment: GreetingMoment
  greeting?: string | null
  welcomeBack?: boolean
  contactName?: string | null
}): string {
  const greeting = opts.greeting?.trim()
  if (opts.moment?.kind === 'first' && greeting) {
    return (
      `## SALUDO INICIAL\n` +
      `Es la primera vez que este cliente escribe. Tu respuesta empieza con el saludo de la agencia, con sus mismas palabras: «${greeting}». ` +
      `Si el cliente escribe en otro idioma, traduce el saludo a ese idioma: todo el mensaje va en su idioma. ` +
      `Despues, en el mismo mensaje, responde lo que pregunto. Si solo saludo, no agregues nada mas que el saludo.`
    )
  }
  if (opts.moment?.kind === 'returning' && opts.welcomeBack) {
    const name = opts.contactName?.trim()
    return (
      `## CLIENTE QUE VUELVE\n` +
      `Este cliente ya habia escrito antes y vuelve despues de ${timeAway(opts.moment.days)}. ` +
      `Tu respuesta TIENE que empezar con una bienvenida de vuelta, corta y calida, por ejemplo «¡Que bueno tenerte de vuelta! ¿Como has estado?» ` +
      `(en el idioma del cliente), y despues responde lo que pregunto. No lo saludes como a alguien nuevo. ` +
      (name
        ? `Su nombre de WhatsApp es "${name.replace(/"/g, '')}": si parece el nombre real de una persona, ponlo en la bienvenida (solo el primer nombre); si es un apodo, emojis o un negocio, saludalo sin nombre. `
        : `No sabes su nombre: saludalo sin nombre. `) +
      (greeting ? `Usa el mismo tono del saludo de la agencia: «${greeting}».` : '')
    )
  }
  return ''
}
