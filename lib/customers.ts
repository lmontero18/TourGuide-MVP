import type { LeadMetadata, LeadStatus } from '@/types'

// Clientes (flag customers): una fila de la lista, tal como la devuelve
// search_customers().
export interface Customer {
  id: string
  name: string | null
  phone: string | null
  channel: string
  conversation_id: string
  last_message_at: string | null
  trips: number
  booked: number
  last_tour: string | null
}

export type CustomerFilter = 'all' | 'booked' | 'never'

export interface CustomerPage {
  total: number
  rows: Customer[]
}

// Un viaje del cliente = una oportunidad (lead), abierta o cerrada.
export interface CustomerTrip {
  id: string
  status: LeadStatus
  tour_interest: string | null
  amount: number | null
  currency: string | null
  metadata: LeadMetadata | null
  created_at: string
}

export interface ContactNote {
  id: string
  body: string
  created_at: string
  author: { full_name: string | null; email: string } | null
}

// Mismo criterio que el chip del tablero de leads: ya habia preguntado o
// reservado antes de lo actual.
export const isReturning = (customer: Pick<Customer, 'trips'>) => customer.trips > 1

// Total vendido, separado por moneda. Las ventas sin monto no suman.
export function bookedTotals(trips: Pick<CustomerTrip, 'status' | 'amount' | 'currency'>[]): [currency: string, sum: number][] {
  const totals = new Map<string, number>()
  for (const t of trips) {
    if (t.status !== 'converted' || t.amount == null) continue
    const currency = t.currency ?? 'USD'
    totals.set(currency, (totals.get(currency) ?? 0) + t.amount)
  }
  return [...totals.entries()]
}
