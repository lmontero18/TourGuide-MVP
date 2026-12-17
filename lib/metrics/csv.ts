import type { CountryStat } from '@/hooks/useCountryMetrics'
import type { BusinessMetrics, LeadStatus, OrgMetrics, TeamMetrics } from '@/types'

// Filas del CSV de cada pestaña de Metricas (Negocio, Equipo, Bot). `t` es
// useTranslations("dashboard.metrics.csv"); `label` es el periodo ya escrito.
type Cell = string | number | null | undefined
type Rows = Cell[][]
type T = (key: string) => string

const STATUSES: LeadStatus[] = ['new', 'contacted', 'qualified', 'converted', 'lost']

// { USD: 120, CRC: 5000 } -> "USD 120; CRC 5000"
function amounts(a: Record<string, number> | undefined): string {
  return Object.entries(a ?? {})
    .map(([currency, value]) => `${currency} ${value}`)
    .join('; ')
}

export function botCsv(data: OrgMetrics, t: T, label: string, cards: { active: string; newContacts: string; readyToClose: string }): Rows {
  return [
    [t('period'), label],
    [cards.active, data.active_conversations],
    [cards.newContacts, data.new_contacts],
    [t('clientMessages'), data.messages.client],
    [t('botMessages'), data.messages.bot],
    [t('agentMessages'), data.messages.agent],
    [cards.readyToClose, data.handoff_events],
    [t('botResponseSeconds'), Math.round(data.response_time.median_seconds ?? 0)],
    [t('teamPickupSeconds'), Math.round(data.pickup.median_seconds ?? 0)],
    [t('afterHoursConversations'), data.after_hours.conversations],
    [],
    [t('date'), t('conversations')],
    ...data.daily.map((d) => [d.date, d.conversations]),
  ]
}

export function businessCsv(data: BusinessMetrics, countries: CountryStat[] | null, t: T, label: string): Rows {
  const rows: Rows = [
    [t('period'), label],
    [t('sales'), data.sales.count],
    [t('salesAmount'), amounts(data.sales.amount)],
    [t('salesPrev'), data.sales_prev.count],
    [t('leads'), data.leads],
    [t('leadsPrev'), data.leads_prev],
    [t('waiting'), data.waiting_count],
    [],
    [t('funnel'), t('count')],
    ...STATUSES.map((s) => [t(`status.${s}`), data.funnel[s] ?? 0]),
  ]
  if (data.top_tours.length) {
    rows.push([], [t('tour'), t('leads'), t('sales')], ...data.top_tours.map((r) => [r.name, r.leads, r.sales]))
  }
  if (countries?.length) {
    rows.push([], [t('country'), t('leads'), t('sales')], ...countries.map((r) => [r.country ?? t('unknownCountry'), r.leads, r.sales]))
  }
  if (data.waiting.length) {
    rows.push([], [t('waitingCustomer'), t('waitingSince'), t('assignee')], ...data.waiting.map((w) => [w.name, w.since, w.assignee]))
  }
  return rows
}

export function teamCsv(data: TeamMetrics, t: T, label: string, withSales: boolean): Rows {
  const team = data.team
  const rows: Rows = [
    [t('period'), label],
    [t('teamResponseMinutes'), team.response_minutes ?? ''],
    [t('longWaits'), team.long_waits],
    [t('handoffs'), team.handoffs],
    [t('handoffsUnanswered'), team.handoffs_unanswered],
  ]
  if (withSales) {
    rows.push([t('sales'), team.sales ?? 0], [t('salesAmount'), amounts(team.sales_amount)], [t('unassignedSales'), team.unassigned_sales ?? 0])
  }
  const head = [t('person'), t('chats'), t('messagesSent'), t('responseMinutes'), t('unanswered')]
  if (withSales) head.push(t('leads'), t('sales'), t('salesAmount'))
  head.push(t('lastUsed'))
  rows.push(
    [],
    head,
    ...data.members.map((m) => {
      const row: Cell[] = [m.name, m.chats, m.messages, m.response_minutes ?? '', m.unanswered]
      if (withSales) row.push(m.leads ?? 0, m.sales ?? 0, amounts(m.sales_amount))
      row.push(m.last_used ?? '')
      return row
    }),
  )
  return rows
}
