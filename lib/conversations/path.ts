// Rutas de la bandeja: /conversations/<id> (clientes) y
// /conversations/business/<id> (negocios).
const BUSINESS_INBOX = '/conversations/business'

// Conversacion abierta segun la ruta; null si solo se ve la lista. Sin el
// caso de negocios se leia "business" como id: el chat abierto nunca se
// marcaba leido y su circulo se quedaba en negro (Luis, 31/12).
export function activeConversationId(pathname: string): string | null {
  const match = pathname.match(/^\/conversations\/(?:business(?:\/|$))?([^/]+)?/)
  return match?.[1] ?? null
}

// Bandeja a la que se vuelve al salir del chat.
export function inboxHref(pathname: string): string {
  return pathname === BUSINESS_INBOX || pathname.startsWith(`${BUSINESS_INBOX}/`) ? BUSINESS_INBOX : '/conversations'
}
