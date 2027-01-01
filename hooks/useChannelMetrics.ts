'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { queryKeys } from '@/lib/query/keys'
import { periodRange } from '@/lib/metrics/periodRange'
import { groupByChannel } from '@/lib/metrics/channels'
import type { MetricsPeriod } from '@/types'

// "De donde llegan tus clientes" (flag webChat): las consultas del periodo por
// canal, cuantas ya son reserva y cuanto suman. RLS deja ver solo la org propia.
export function useChannelMetrics(period: MetricsPeriod, enabled: boolean) {
  const { data, isError } = useQuery({
    queryKey: [...queryKeys.businessMetrics(period), 'channels'],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { from, to } = periodRange(period)
      const { data, error } = await createClient()
        .from('leads')
        .select('status, amount, currency, contacts(channel)')
        .gte('created_at', from.toISOString())
        .lt('created_at', to.toISOString())
        .limit(5000)
      if (error) throw error
      return groupByChannel(
        (data ?? []).map((lead) => ({
          ...lead,
          channel: (Array.isArray(lead.contacts) ? lead.contacts[0] : lead.contacts)?.channel ?? null,
        })),
      )
    },
  })
  return { data: data ?? null, error: isError }
}
