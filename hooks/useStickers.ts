'use client'

import { useCallback, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { createClient } from '@/lib/supabase/client'
import { queryKeys } from '@/lib/query/keys'
import { listStickers, signStickers } from '@/lib/supabase/queries/stickers'
import { useAuth } from '@/hooks/useAuth'
import type { Sticker } from '@/lib/stickers'

const SIGNED_URL_TTL_SECONDS = 3600
// Se vuelven a firmar antes de que venza la URL de 1 h.
const REFRESH_MS = 50 * 60 * 1000

export interface StickerWithUrl extends Sticker {
  url: string
}

// Stickers guardados de la agencia (flag stickers): los que se mandan desde el
// chat. save/upload/remove tiran Error con el texto para el toast.
export function useStickers(enabled: boolean) {
  const t = useTranslations('dashboard.chat.stickers')
  const { orgId } = useAuth()
  const queryClient = useQueryClient()
  const key = useMemo(() => queryKeys.stickers(orgId), [orgId])

  const { data, isPending, isError } = useQuery({
    queryKey: key,
    enabled: enabled && !!orgId,
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
    queryFn: async (): Promise<StickerWithUrl[]> => {
      const supabase = createClient()
      const stickers = await listStickers(supabase, orgId!)
      const urls = await signStickers(supabase, stickers.map((s) => s.path), SIGNED_URL_TTL_SECONDS)
      return stickers.flatMap((s) => {
        const url = urls.get(s.path)
        return url ? [{ ...s, url }] : []
      })
    },
  })

  const request = useCallback(
    async (url: string, init: RequestInit, fallback: string) => {
      const res = await fetch(url, init)
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error ?? fallback)
      await queryClient.invalidateQueries({ queryKey: key })
    },
    [queryClient, key]
  )

  const save = useCallback(
    (messageId: string) =>
      request(
        '/api/stickers',
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messageId }) },
        t('saveError')
      ),
    [request, t]
  )

  const upload = useCallback(
    (file: File) => {
      const body = new FormData()
      body.append('file', file)
      return request('/api/stickers', { method: 'POST', body }, t('saveError'))
    },
    [request, t]
  )

  const remove = useCallback(
    (id: string) => request(`/api/stickers/${id}`, { method: 'DELETE' }, t('removeError')),
    [request, t]
  )

  return { stickers: data ?? [], loading: isPending, error: isError, save, upload, remove }
}
