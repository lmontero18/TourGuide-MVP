'use client'

import { useCallback } from 'react'
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { queryKeys } from '@/lib/query/keys'
import type { CustomerFilter } from '@/lib/customers'
import { addContactNote, deleteContactNote, listContactNotes, listCustomerTrips, searchCustomers } from '@/lib/supabase/queries/customers'
import { useAuth } from '@/hooks/useAuth'

// Lista de clientes de a paginas. Al buscar o filtrar queda la lista anterior
// hasta que llega la nueva, asi la tabla no parpadea con cada letra.
export function useCustomers(query: string, filter: CustomerFilter) {
  const { orgId } = useAuth()
  const { data, isError, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: queryKeys.customers(orgId, query, filter),
    enabled: !!orgId,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => searchCustomers(createClient(), { query, filter, offset: pageParam }),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.rows.length, 0)
      return last.rows.length > 0 && loaded < last.total ? loaded : undefined
    },
    placeholderData: keepPreviousData,
  })
  // Si entra un mensaje entre dos paginas, el orden se corre y un cliente puede
  // venir repetido.
  const seen = new Set<string>()
  const customers = data?.pages.flatMap((p) => p.rows).filter((c) => !seen.has(c.id) && seen.add(c.id)) ?? null
  return {
    customers,
    total: data?.pages.at(-1)?.total ?? 0,
    error: isError,
    loadMore: () => void fetchNextPage(),
    hasMore: hasNextPage,
    loadingMore: isFetchingNextPage,
  }
}

// La clave empieza con 'leads': cuando cambia un lead se refresca sola.
export function useCustomerTrips(contactId: string) {
  return useQuery({
    queryKey: queryKeys.customerTrips(contactId),
    queryFn: () => listCustomerTrips(createClient(), contactId),
  })
}

// Notas del equipo. add/remove tiran Error; el que llama avisa.
export function useContactNotes(contactId: string) {
  const { orgId, user } = useAuth()
  const queryClient = useQueryClient()
  const { data, isPending, isError } = useQuery({
    queryKey: queryKeys.contactNotes(contactId),
    queryFn: () => listContactNotes(createClient(), contactId),
  })

  const reload = useCallback(async () => {
    // La lista tambien busca en las notas.
    void queryClient.invalidateQueries({ queryKey: ['customers'] })
    await queryClient.invalidateQueries({ queryKey: queryKeys.contactNotes(contactId) })
  }, [queryClient, contactId])

  const add = useCallback(
    async (body: string) => {
      if (!orgId || !user) throw new Error('no session')
      await addContactNote(createClient(), { org_id: orgId, contact_id: contactId, author_id: user.id, body: body.trim() })
      await reload()
    },
    [orgId, user, contactId, reload],
  )
  const remove = useCallback(
    async (id: string) => {
      await deleteContactNote(createClient(), id)
      await reload()
    },
    [reload],
  )

  return { notes: data ?? [], loading: isPending, error: isError, add, remove }
}
