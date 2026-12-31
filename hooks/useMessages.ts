'use client'

import { useCallback, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { queryKeys } from '@/lib/query/keys'
import type { Message } from '@/types'

const COLUMNS = 'id, conversation_id, role, content, from_bot, channel, media_url, media_type, created_at, delivery_status, delivery_error_code, sender_id, template_name, sender:users!messages_sender_id_fkey(full_name, email)'

const REACTION_COLUMNS = 'wa_message_id, client_reaction, agent_reaction'

// Supabase devuelve como mucho 1000 filas por consulta (max_rows). Se piden los
// mas recientes: del mas viejo al mas nuevo, un chat con mas de 1000 mensajes
// (historial importado) se quedaba sin los de hoy y con la ventana de 24 h
// cerrada. Los anteriores a estos no se muestran.
const MAX_MESSAGES = 1000

// Mensajes de una conversacion: carga inicial con TanStack Query (volver a
// una conversacion ya abierta es instantaneo) + los nuevos por Realtime.
// withAttendant (flag attendants): trae tambien quien estaba atendiendo. Solo
// con el flag, para que el resto de las orgs no dependa de la tabla nueva. Va
// en la clave: los flags llegan despues del primer render y hay que recargar.
// withReactions (flag messageReactions): igual, trae las reacciones.
// withOrders (flag catalogOrders): igual, el detalle de los pedidos.
export function useMessages(conversationId: string, { withAttendant = false, withReactions = false, withOrders = false } = {}) {
  const queryClient = useQueryClient()
  const key = [...queryKeys.messages(conversationId), withAttendant, withReactions, withOrders] as const

  const { data, isPending } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from('messages')
        .select([COLUMNS, withAttendant && 'attendant:attendants(name)', withReactions && REACTION_COLUMNS, withOrders && 'order_data'].filter(Boolean).join(', '))
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(MAX_MESSAGES)
      if (error) throw error
      return ((data ?? []) as unknown as Message[]).reverse()
    },
    // Realtime ya trae los nuevos: no refetch al volver a la pestaña.
    refetchOnWindowFocus: false,
  })

  useEffect(() => {
    const cacheKey = [...queryKeys.messages(conversationId), withAttendant, withReactions, withOrders]
    const supabase = createClient()
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const msg = payload.new as Message
          queryClient.setQueryData<Message[]>(cacheKey, (prev) =>
            prev?.some((m) => m.id === msg.id) ? prev : [...(prev ?? []), msg]
          )
          // Realtime no trae el join del remitente: si lo escribio un agente,
          // se recarga para mostrar su nombre en la burbuja.
          if (msg.sender_id) void queryClient.invalidateQueries({ queryKey: queryKeys.messages(conversationId) })
        }
      )
      // Estado de entrega (enviado → entregado → leido, o fallido) que marca
      // el webhook de Meta sobre un mensaje ya mostrado.
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const msg = payload.new as Message
          queryClient.setQueryData<Message[]>(cacheKey, (prev) =>
            prev?.map((m) => (m.id === msg.id ? { ...m, ...msg } : m))
          )
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId, queryClient, withAttendant, withReactions, withOrders])

  // Reaccion propia: se ve al instante y despues la confirma Realtime.
  const setAgentReaction = useCallback(
    (messageId: string, emoji: string | null) => {
      queryClient.setQueryData<Message[]>([...queryKeys.messages(conversationId), withAttendant, withReactions, withOrders], (prev) =>
        prev?.map((m) => (m.id === messageId ? { ...m, agent_reaction: emoji } : m))
      )
    },
    [conversationId, queryClient, withAttendant, withReactions, withOrders]
  )

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.messages(conversationId) }),
    [conversationId, queryClient]
  )

  return { messages: data ?? [], loading: isPending, setAgentReaction, refresh }
}
