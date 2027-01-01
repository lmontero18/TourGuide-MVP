// Pedido que el cliente manda desde el catalogo de WhatsApp (flag catalogOrders).
// Meta manda codigo, cantidad y precio por unidad, nunca el nombre: lo pone el
// equipo una vez por codigo (tabla catalog_products). Puro: webhook, API y chat.

export interface OrderItem {
  // product_retailer_id de Meta. null = no vino: no se le puede poner nombre.
  code: string | null
  qty: number
  // null = el catalogo no tiene precio (Meta manda 0). Los pedidos del 31/12 guardaron 0.
  price: number | null
  currency: string | null
  name: string | null
}

export interface OrderData {
  items: OrderItem[]
  // Nota que el cliente escribio con el pedido.
  text: string | null
}

export const MAX_PRODUCT_NAME = 120
const MAX_ITEMS = 100
const MAX_CODE = 256
const MAX_TEXT = 4096

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')

// null = sin productos: el mensaje queda como "[Pedido]".
export function parseOrder(raw: unknown): OrderData | null {
  const order = obj(raw)
  const list = Array.isArray(order.product_items) ? order.product_items.slice(0, MAX_ITEMS) : []
  if (!list.length) return null
  const items = list.map((value): OrderItem => {
    const item = obj(value)
    const code = str(item.product_retailer_id)
    const price = str(item.item_price)
    const currency = str(item.currency).toUpperCase()
    return {
      code: code && code.length <= MAX_CODE ? code : null,
      qty: Math.max(1, Math.trunc(Number(item.quantity)) || 1),
      price: price && Number(price) > 0 ? Number(price) : null,
      currency: /^[A-Z]{3}$/.test(currency) ? currency : null,
      name: null,
    }
  })
  return { items, text: str(order.text).slice(0, MAX_TEXT) || null }
}

export function orderCodes(order: OrderData): string[] {
  return [...new Set(order.items.flatMap((i) => i.code ?? []))]
}

export function withNames(order: OrderData, names: ReadonlyMap<string, string>): OrderData {
  return { ...order, items: order.items.map((i) => ({ ...i, name: (i.code && names.get(i.code)) || i.name })) }
}

// null si falta un precio o hay mas de una moneda: un total a medias engaña.
export function orderTotal(order: OrderData): { amount: number; currency: string | null } | null {
  const currency = order.items[0]?.currency ?? null
  let amount = 0
  for (const i of order.items) {
    if (!i.price || i.currency !== currency) return null
    amount += i.price * i.qty
  }
  return order.items.length ? { amount: Math.round(amount * 100) / 100, currency } : null
}

const money = (amount: number, currency: string | null) =>
  `${currency ? `${currency} ` : ''}${Number.isInteger(amount) ? amount : amount.toFixed(2)}`

// orderNote (lib/bot/pending.ts) busca este texto.
const UNNAMED = 'producto sin nombre'

// Lo que se guarda en messages.content: lo leen el bot, la ficha y la bandeja.
export function detailedOrderContent(order: OrderData): string {
  const count = order.items.reduce((sum, i) => sum + i.qty, 0)
  const total = orderTotal(order)
  return [
    `[Pedido: ${count} ${count === 1 ? 'producto' : 'productos'} del catálogo]`,
    ...order.items.map((i) => `${i.qty} × ${i.name ?? UNNAMED}${!i.price ? '' : ` (${money(i.price, i.currency)} c/u)`}`),
    ...(total ? [`Total: ${money(total.amount, total.currency)}`] : []),
    ...(order.text ? [order.text] : []),
  ].join('\n')
}
