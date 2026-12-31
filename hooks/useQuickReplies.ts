'use client'

import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { queryKeys } from '@/lib/query/keys'
import { hasFeature } from '@/lib/features'
import type { QuickReply } from '@/lib/quickReplies'
import { createQuickReply, deleteQuickReply, listQuickReplies, updateQuickReply } from '@/lib/supabase/queries/quickReplies'
import { useAuth } from '@/hooks/useAuth'

// Sin id = nueva.
export type QuickReplyInput = Omit<QuickReply, 'id'> & { id?: string }

// Respuestas rapidas de la agencia (flag quickReplies): el menu "/" del chat y
// su pestaña en Plantillas. save/remove tiran Error; el que llama avisa.
export function useQuickReplies() {
  const { orgId, featureFlags } = useAuth()
  const queryClient = useQueryClient()
  const enabled = !!orgId && hasFeature(featureFlags, 'quickReplies')

  const { data, isPending, isError } = useQuery({
    queryKey: queryKeys.quickReplies(orgId),
    queryFn: () => listQuickReplies(createClient(), orgId!),
    enabled,
  })

  const reload = useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.quickReplies(orgId) }),
    [queryClient, orgId],
  )

  const save = useCallback(
    async ({ id, name, body }: QuickReplyInput) => {
      const input = { name: name.trim(), body: body.trim() }
      if (id) await updateQuickReply(createClient(), { id, ...input })
      else await createQuickReply(createClient(), orgId!, input)
      await reload()
    },
    [orgId, reload],
  )

  const remove = useCallback(
    async (id: string) => {
      await deleteQuickReply(createClient(), id)
      await reload()
    },
    [reload],
  )

  return { enabled, replies: data ?? [], loading: isPending, error: isError, save, remove }
}
