'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { queryKeys } from '@/lib/query/keys'
import { periodRange } from '@/lib/metrics/periodRange'
import { phoneCountry } from '@/lib/phone/country'
import { WEB_CHANNEL } from '@/lib/webchat/config'
import type { MetricsPeriod } from '@/types'

export interface CountryStat {
  country: string | null // ISO ("CR") o null si el numero no se reconoce
  leads: number
  sales: number
}

// "De donde son tus clientes": consultas (leads) del periodo agrupadas por el
// pais del numero, y cuantas ya son reserva. El pais se saca del numero en el
// navegador (lib/phone/country.ts): no hay columna en la DB. RLS deja ver solo
// la org propia.
export function useCountryMetrics(period: MetricsPeriod, enabled: boolean) {
  const { data, isError, isPending, isPlaceholderData } = useQuery({
    queryKey: [...queryKeys.businessMetrics(period), 'countries'],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { from, to } = periodRange(period)
      const { data, error } = await createClient()
        .from('leads')
        .select('status, contacts(phone, channel)')
        .gte('created_at', from.toISOString())
        .lt('created_at', to.toISOString())
        .limit(5000)
      if (error) throw error
      const byCountry = new Map<string | null, CountryStat>()
      for (const lead of data ?? []) {
        const contact = Array.isArray(lead.contacts) ? lead.contacts[0] : lead.contacts
        // Los de la pagina web no tienen numero.
        if (contact?.channel === WEB_CHANNEL) continue
        const country = phoneCountry(contact?.phone)
        const row = byCountry.get(country) ?? { country, leads: 0, sales: 0 }
        row.leads += 1
        if (lead.status === 'converted') row.sales += 1
        byCountry.set(country, row)
      }
      return [...byCountry.values()].sort((a, b) => b.leads - a.leads || b.sales - a.sales)
    },
  })
  return { data: data ?? null, error: isError, loading: isPending || isPlaceholderData }
}
