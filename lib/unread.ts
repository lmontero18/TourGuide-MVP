// Conversaciones con algo nuevo, separadas como el menu: clientes y negocios
// (flag businessContacts). Sin el flag todo es de clientes. Las resueltas no
// cuentan: las atendio el bot o el equipo y no esperan nada.
interface UnreadItem {
  contactKind: 'customer' | 'business'
  status: string
  unreadCount: number
}

export function countUnread(conversations: UnreadItem[], splitBusiness: boolean): { customers: number; business: number } {
  const waiting = conversations.filter((c) => c.unreadCount > 0 && c.status !== 'resolved')
  const business = splitBusiness ? waiting.filter((c) => c.contactKind === 'business').length : 0
  return { customers: waiting.length - business, business }
}
