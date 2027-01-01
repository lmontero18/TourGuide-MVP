// Consultas por canal (Metricas > Negocio, flag webChat). Puro.
export const CHANNELS = ['whatsapp', 'web'] as const
export type Channel = (typeof CHANNELS)[number]

export interface ChannelStat {
  channel: Channel
  leads: number
  sales: number
  // Vendido por moneda: no se mezclan dolares con colones.
  amount: Record<string, number>
}

interface LeadRow {
  status: string
  amount: number | null
  currency: string | null
  channel: string | null
}

// Siempre los dos canales, aunque uno este en cero. Sin canal = WhatsApp (los
// contactos viejos).
export function groupByChannel(leads: LeadRow[]): ChannelStat[] {
  const stats = CHANNELS.map((channel): ChannelStat => ({ channel, leads: 0, sales: 0, amount: {} }))
  for (const lead of leads) {
    const row = stats[lead.channel === 'web' ? 1 : 0]
    row.leads += 1
    if (lead.status !== 'converted') continue
    row.sales += 1
    if (lead.amount && lead.currency) row.amount[lead.currency] = (row.amount[lead.currency] ?? 0) + lead.amount
  }
  return stats
}
