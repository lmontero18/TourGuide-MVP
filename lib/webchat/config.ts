// Chat web (flag `webChat`): valores por defecto y reglas que comparten la
// pantalla de Configuracion, el chat de la pagina y el servidor. Puro.
import type { Tour, WebChatSettings } from '@/types'

export const WEB_CHANNEL = 'web'
export const WEB_LANGS = ['es', 'en'] as const
export type WebLang = (typeof WEB_LANGS)[number]

// Un mensaje del visitante. WhatsApp deja 4096; en la pagina alcanza con esto.
export const WEB_MESSAGE_MAX = 2000
export const WEB_GREETING_MAX = 160
export const WEB_BUTTON_MAX = 24
export const WEB_TOURS_MAX = 6

export const WEB_COLOR = '#1d6b45'
export const WEB_COLORS = ['#1d6b45', '#1f4e8c', '#a63d1f', '#22252a']
export const HEX_COLOR = /^#[0-9a-f]{6}$/i

const DEFAULTS: Record<WebLang, { greeting: string; button: string }> = {
  es: { greeting: '¡Hola! ¿Qué tour te interesa?', button: 'Escríbenos' },
  en: { greeting: 'Hi! Which tour are you interested in?', button: 'Message us' },
}
export const webDefaults = (lang: WebLang) => DEFAULTS[lang]

export function webLang(value: string | null | undefined): WebLang {
  return value?.toLowerCase().startsWith('en') ? 'en' : 'es'
}

// Lo que necesita el chat para dibujarse. Es publico: nada que no este ya en la
// pagina de la agencia.
export interface PublicWebChat {
  name: string
  logo: string | null
  initials: string
  color: string
  // Texto que se lee sobre `color`.
  ink: string
  side: 'right' | 'left'
  greeting: Record<WebLang, string>
  button: Record<WebLang, string>
  tours: string[]
}

export function publicWebChat(org: {
  name: string
  logo: string | null
  initials: string
  tours: Pick<Tour, 'id' | 'name'>[]
  settings: WebChatSettings | undefined
}): PublicWebChat {
  const s = org.settings ?? {}
  const color = s.color && HEX_COLOR.test(s.color) ? s.color.toLowerCase() : WEB_COLOR
  const text = (key: 'greeting' | 'button') => ({
    es: s[key]?.es?.trim() || DEFAULTS.es[key],
    en: s[key]?.en?.trim() || DEFAULTS.en[key],
  })
  return {
    name: org.name,
    logo: org.logo,
    initials: org.initials,
    color,
    ink: inkOn(color),
    side: s.side === 'left' ? 'left' : 'right',
    greeting: text('greeting'),
    button: text('button'),
    // En el orden que los eligio la agencia; uno borrado ya no sale.
    tours: (s.tours ?? [])
      .map((id) => org.tours.find((tour) => tour.id === id)?.name.trim())
      .filter((name): name is string => !!name)
      .slice(0, WEB_TOURS_MAX),
  }
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// Blanco o casi negro, el que mas contrasta con el color de la agencia.
export function inkOn(hex: string): string {
  const l = luminance(hex)
  return 1.05 / (l + 0.05) >= (l + 0.05) / (luminance('#17211b') + 0.05) ? '#ffffff' : '#17211b'
}

// Lo que pega la agencia en su pagina. Carga chat.js desde adentro, como Google
// Tag Manager, en vez de un <script src>: los plugins de cache de WordPress
// (LiteSpeed, SiteGround) copian ese archivo a la pagina de la agencia o lo
// juntan con otros, y ahi perdia de que agencia era y el chat no salia.
export const webChatSnippet = (site: string, slug: string) =>
  `<script>(function(){var s=document.createElement('script');s.src='${site}/chat.js?agencia=${encodeURIComponent(slug)}';s.async=true;document.head.appendChild(s)})()</script>`

// Respuestas del bot por agencia en 24 h, sumando todos sus chats web. Los otros
// topes son por chat: sin este, quien abre muchos chats puede gastar IA sin fin.
// Una agencia con 50 visitantes al dia, a 6 respuestas cada uno, usa 300.
export const WEB_BOT_REPLIES_PER_DAY = 1000

// El visitante no tiene telefono ni nombre de perfil: se llama asi en la
// bandeja hasta que dice su nombre (lib/leads/sync.ts).
export const visitorName = (n: number) => `Visitante ${1000 + (Math.abs(Math.trunc(n)) % 9000)}`
export const isVisitorName = (name: string | null | undefined) => /^Visitante \d{4}$/.test(name ?? '')

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/i

// El correo que hay en un texto, o null.
export function findEmail(text: string | null | undefined): string | null {
  return EMAIL.exec(text ?? '')?.[0].toLowerCase() ?? null
}

// "¿Me dejas tu nombre y tu correo para que el equipo te conteste?": nombra al
// equipo pero todavia no lo paso, espera el dato. Sin esto el seguro de
// promisesTeam lo pasaba antes de tenerlo. La lista de DATOS PARA RESERVAR
// ("Correo:") tambien lo pide, sin signo de pregunta.
export function asksContact(reply: string): boolean {
  if (/^[\s*•-]*(correo|e-?mail)[^:\n]{0,40}:[\s*]*$/im.test(reply)) return true
  return (reply.match(/[^.?!\n]+\?/g) ?? []).some((q) => /\b(correo|e-?mail|whats ?app|tel[eé]fono|phone|contact)/i.test(q))
}

// ¿El visitante dejo como contactarlo? Un correo, o un numero de 8 digitos o mas
// (una fecha como 12/02/2027 no cuenta).
export function givesContact(text: string): boolean {
  return !!findEmail(text) || /\+?\d(?:[ .()-]{0,2}\d){7,}/.test(text.replace(/\b\d{1,4}([/.-])\d{1,2}\1\d{1,4}\b/g, ''))
}

// Sin correo ni WhatsApp, si cierra la pagina nadie le puede contestar: hay que
// pedirlo antes de pasarlo con el equipo, una sola vez. `turns`: el chat entero.
export function needsContact(turns: { role: string; content: string }[]): boolean {
  return !turns.some((m) => (m.role === 'user' ? givesContact(m.content) : m.role === 'assistant' && asksContact(m.content)))
}
