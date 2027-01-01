'use client'

import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ASSIGNED_AGENT_EMBED, toAssignee } from '@/lib/assignee'
import type { Assignee, ContactKind, ConversationStatus, MessageRole } from '@/types'

export interface ConversationListItem {
  id: string
  contactId: string
  // 'business' = agencia/proveedor/socio: pestaña Negocios, sin bot ni lead.
  contactKind: ContactKind
  contactName: string | null
  contactPhone: string
  // Canal por el que escribe el cliente (hoy siempre 'whatsapp').
  channel: string | null
  lastMessage: string
  // ISO crudo para ordenar; el "hace X" lo formatea ConversationItem segun el idioma.
  lastMessageIso: string | null
  // Quien escribio el ultimo mensaje: 'user' = el cliente espera respuesta.
  lastRole: MessageRole | null
  status: ConversationStatus
  botActive: boolean
  assignee: Assignee | null
  // Mensajes del cliente sin leer por el usuario actual (0 en la abierta).
  unreadCount: number
  // La marco a mano como no leida (conversation_reads.marked_unread).
  markedUnread: boolean
}

interface ConversationRow {
  id: string
  contact_id: string
  status: ConversationStatus
  bot_active: boolean
  last_message_at: string | null
  contact: { name: string | null; phone: string; channel: string; kind: ContactKind | null } | null
  assigned_agent: { id: string; full_name: string | null; email: string } | null
  messages: { content: string; role: MessageRole }[]
}

// Eventos para avisos (CODE-175). El hook solo los detecta; quien decide si
// suena / notifica (segun usuario, conversacion abierta, preferencias) es el
// ConversationsProvider.
export interface ConversationEvents {
  // La conversacion paso a "esperando agente" (el bot pidio un humano).
  onHandoff?: (item: ConversationListItem) => void
  // Llego un mensaje del cliente.
  onCustomerMessage?: (item: ConversationListItem, content: string) => void
  // Cambio el agente asignado (incluye "otro agente me la tomo").
  onAssigneeChanged?: (previous: Assignee | null, item: ConversationListItem) => void
  // Estaba resuelta, el cliente volvio a escribir y la conversacion volvio a
  // quien la atendio hace poco, no al bot (flag stickyAgent).
  onReturned?: (item: ConversationListItem) => void
}

const LIST_SELECT = `id, contact_id, status, bot_active, last_message_at,
  contact:contacts(name, phone, channel, kind),
  ${ASSIGNED_AGENT_EMBED},
  messages(content, role, created_at)`

function toItem(c: ConversationRow): ConversationListItem {
  return {
    id: c.id,
    contactId: c.contact_id,
    contactKind: c.contact?.kind === 'business' ? 'business' : 'customer',
    contactName: c.contact?.name ?? null,
    contactPhone: c.contact?.phone ?? '',
    channel: c.contact?.channel ?? null,
    lastMessage: c.messages?.[0]?.content ?? '',
    lastMessageIso: c.last_message_at,
    lastRole: c.messages?.[0]?.role ?? null,
    status: c.status,
    botActive: c.bot_active,
    assignee: toAssignee(c.assigned_agent),
    unreadCount: 0,
    markedUnread: false,
  }
}

// El bot tiene la conversacion y el ultimo mensaje es suyo.
function answeredByBot(c: ConversationListItem): boolean {
  return c.botActive && c.lastRole === 'assistant'
}

function sortByRecent(list: ConversationListItem[]): ConversationListItem[] {
  return [...list].sort((a, b) => {
    if (!a.lastMessageIso) return 1
    if (!b.lastMessageIso) return -1
    return b.lastMessageIso.localeCompare(a.lastMessageIso)
  })
}

// Lista de conversaciones de la org con realtime. La carga completa ocurre una
// sola vez; despues cada evento parchea solo la fila afectada en memoria
// (antes cada mensaje de cualquier conversacion volvia a pedir la lista entera
// con un sub-select de mensajes por fila). Solo va a la red cuando falta un
// dato: conversacion nueva o agente recien asignado (hace falta su nombre).
export function useConversations(
  orgId: string | null,
  activeId: string | null = null,
  events: ConversationEvents = {}
) {
  const [conversations, setConversations] = useState<ConversationListItem[]>([])
  const [loading, setLoading] = useState(true)
  // No leidos por conversacion para el usuario actual (conversation_reads).
  const [unread, setUnread] = useState<Record<string, number>>({})
  // Marcadas a mano como no leidas; se quita al abrirlas.
  const [marked, setMarked] = useState<Record<string, boolean>>({})
  // activeId leido desde los handlers de realtime sin re-suscribir el canal.
  const activeRef = useRef<string | null>(activeId)
  // Callbacks frescos sin re-suscribir el canal.
  const eventsRef = useRef<ConversationEvents>(events)
  useEffect(() => {
    activeRef.current = activeId
    eventsRef.current = events
  })
  // Espejo sincronico del estado: los handlers de realtime deciden si hace
  // falta ir a la red sin meter side effects dentro de setState.
  const listRef = useRef<ConversationListItem[]>([])

  const commit = useCallback((next: ConversationListItem[]) => {
    listRef.current = next
    setConversations(next)
  }, [])

  const upsert = useCallback(
    (item: ConversationListItem) => {
      const rest = listRef.current.filter((c) => c.id !== item.id)
      commit(sortByRecent([item, ...rest]))
    },
    [commit]
  )

  const fetchOne = useCallback(
    async (id: string): Promise<ConversationListItem | null> => {
      const { data } = await createClient()
        .from('conversations')
        .select(LIST_SELECT)
        .eq('id', id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false, foreignTable: 'messages' })
        .limit(1, { foreignTable: 'messages' })
        .maybeSingle()
      if (!data) return null
      const item = toItem(data as unknown as ConversationRow)
      upsert(item)
      return item
    },
    [upsert]
  )

  // Marca leida en la DB y limpia el contador local. Se llama al abrir una
  // conversacion y cuando llega un mensaje a la que esta abierta.
  const markRead = useCallback((id: string) => {
    createClient()
      .rpc('mark_conversation_read', { p_conversation_id: id })
      .then(({ error }) => {
        if (error) console.error('Error marking conversation read:', error)
        setUnread((prev) => (prev[id] ? { ...prev, [id]: 0 } : prev))
        setMarked((prev) => (prev[id] ? { ...prev, [id]: false } : prev))
      })
  }, [])

  // Deja el chat pendiente para el usuario actual. false = no se pudo guardar.
  const markUnread = useCallback(async (id: string): Promise<boolean> => {
    const { error } = await createClient().rpc('mark_conversation_unread', { p_conversation_id: id })
    if (error) {
      console.error('Error marking conversation unread:', error)
      return false
    }
    setMarked((prev) => ({ ...prev, [id]: true }))
    return true
  }, [])

  useEffect(() => {
    if (activeId) markRead(activeId)
  }, [activeId, markRead])

  useEffect(() => {
    if (!orgId) return
    let cancelled = false
    const supabase = createClient()

    // Carga completa (lista + no leidos). Se repite al volver a la pestaña y
    // al reconectar realtime: con la pestaña en segundo plano o la compu
    // suspendida el websocket se cae y los eventos de ese rato no se
    // reenvian, asi que la bandeja quedaba congelada hasta recargar.
    let lastLoad = 0
    let dropped = false
    const load = () => {
      lastLoad = Date.now()
      supabase
        .from('conversations')
        .select(LIST_SELECT)
        .eq('org_id', orgId)
        .is('deleted_at', null)
        .order('last_message_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false, foreignTable: 'messages' })
        .limit(1, { foreignTable: 'messages' })
        .then(({ data, error }) => {
          if (cancelled) return
          if (error) {
            console.error('Error loading conversations:', error)
          } else {
            commit(((data ?? []) as unknown as ConversationRow[]).map(toItem))
          }
          setLoading(false)
        })

      supabase.rpc('get_unread_counts').then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          console.error('Error loading unread counts:', error)
          return
        }
        const rows = (data ?? []) as { conversation_id: string; unread: number }[]
        setUnread(Object.fromEntries(rows.map((r) => [r.conversation_id, Number(r.unread)])))
      })

      // RLS: solo las filas del usuario actual.
      supabase
        .from('conversation_reads')
        .select('conversation_id')
        .eq('marked_unread', true)
        .then(({ data, error }) => {
          if (cancelled) return
          if (error) {
            console.error('Error loading conversations marked unread:', error)
            return
          }
          setMarked(Object.fromEntries((data ?? []).map((r) => [r.conversation_id, true])))
        })
    }
    load()

    const channel = supabase
      .channel(`conversations:${orgId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'conversations', filter: `org_id=eq.${orgId}` },
        (payload) => { fetchOne((payload.new as { id: string }).id) }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'conversations', filter: `org_id=eq.${orgId}` },
        (payload) => {
          const row = payload.new as {
            id: string
            status: ConversationStatus
            bot_active: boolean
            last_message_at: string | null
            assigned_agent_id: string | null
            deleted_at: string | null
          }
          // Eliminada (borrado logico): sale de la lista.
          if (row.deleted_at) {
            commit(listRef.current.filter((c) => c.id !== row.id))
            return
          }
          const current = listRef.current.find((c) => c.id === row.id)
          const becameHandoff = current?.status !== 'pending' && row.status === 'pending' && !row.assigned_agent_id
          const returned = current?.status === 'resolved' && row.status === 'open' && !row.bot_active && !!row.assigned_agent_id
          // Agente nuevo: el payload trae el id pero no el nombre.
          if (!current || (row.assigned_agent_id ?? null) !== (current.assignee?.id ?? null)) {
            const previous = current?.assignee ?? null
            fetchOne(row.id).then((item) => {
              if (!item) return
              if (becameHandoff) eventsRef.current.onHandoff?.(item)
              if (returned) eventsRef.current.onReturned?.(item)
              else if (current && (previous?.id ?? null) !== (item.assignee?.id ?? null)) {
                eventsRef.current.onAssigneeChanged?.(previous, item)
              }
            })
            return
          }
          const updated = {
            ...current,
            status: row.status,
            botActive: row.bot_active,
            lastMessageIso: row.last_message_at,
          }
          upsert(updated)
          if (becameHandoff) eventsRef.current.onHandoff?.(updated)
        }
      )
      .on(
        'postgres_changes',
        // DELETE payload only includes primary key (no org_id), so we can't filter server-side.
        // Filter client-side by checking if the id is in our local list.
        { event: 'DELETE', schema: 'public', table: 'conversations' },
        (payload) => {
          const deletedId = (payload.old as { id?: string })?.id
          if (deletedId) commit(listRef.current.filter((c) => c.id !== deletedId))
        }
      )
      .on(
        'postgres_changes',
        // Contacto marcado como negocio / cliente (por la IA o una persona):
        // la conversacion cambia de pestaña sin recargar. Tambien el nombre: un
        // visitante de la pagina web deja de ser "Visitante 4821" al decirlo.
        { event: 'UPDATE', schema: 'public', table: 'contacts', filter: `org_id=eq.${orgId}` },
        (payload) => {
          const row = payload.new as { id: string; kind: string | null; name: string | null }
          const kind: ContactKind = row.kind === 'business' ? 'business' : 'customer'
          if (!listRef.current.some((c) => c.contactId === row.id && (c.contactKind !== kind || c.contactName !== row.name))) return
          commit(listRef.current.map((c) => (c.contactId === row.id ? { ...c, contactKind: kind, contactName: row.name } : c)))
        }
      )
      .on(
        'postgres_changes',
        // messages no tiene org_id: RLS de realtime solo entrega los de la org.
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new as { conversation_id: string; content: string; created_at: string; role: string }
          if (msg.role === 'user') {
            if (msg.conversation_id === activeRef.current) {
              markRead(msg.conversation_id)
            } else {
              setUnread((prev) => ({ ...prev, [msg.conversation_id]: (prev[msg.conversation_id] ?? 0) + 1 }))
            }
          }
          const current = listRef.current.find((c) => c.id === msg.conversation_id)
          if (!current) {
            fetchOne(msg.conversation_id).then((item) => {
              if (item && msg.role === 'user') eventsRef.current.onCustomerMessage?.(item, msg.content)
            })
            return
          }
          const updated = {
            ...current,
            lastMessage: msg.content,
            lastMessageIso: msg.created_at,
            lastRole: msg.role as MessageRole,
          }
          upsert(updated)
          if (msg.role === 'user') eventsRef.current.onCustomerMessage?.(updated, msg.content)
        }
      )
      .subscribe((status) => {
        // Se cayo el canal: al volver a suscribirse hay que recargar lo perdido.
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          dropped = true
        } else if (status === 'SUBSCRIBED' && dropped) {
          dropped = false
          load()
        }
      })

    // Pestaña que vuelve a primer plano (o vuelve la red): recargar si paso
    // un rato. Barato: es la misma query de la carga inicial.
    const STALE_MS = 30_000
    const refresh = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastLoad > STALE_MS) load()
    }
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('online', refresh)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('online', refresh)
      supabase.removeChannel(channel)
    }
  }, [orgId, commit, fetchOne, upsert, markRead])

  // La abierta siempre cuenta 0 (se marca leida al abrir, sin esperar la DB).
  // Lo que el bot ya contesto tampoco es nuevo mientras siga a cargo; si pasa
  // la conversacion al equipo, vuelve a salir sin leer (pedido de Luis, 30/12).
  // La marcada a mano sale sin leer siempre, la haya contestado quien sea.
  const withUnread = useMemo(
    () =>
      conversations.map((c) => {
        if (c.id === activeId) return { ...c, unreadCount: 0, markedUnread: false }
        const count = answeredByBot(c) ? 0 : unread[c.id] ?? 0
        const markedUnread = !!marked[c.id]
        return { ...c, unreadCount: markedUnread ? Math.max(1, count) : count, markedUnread }
      }),
    [conversations, unread, marked, activeId]
  )

  // Sin org (usuario sin onboarding) no hay nada que cargar.
  if (!orgId) return { conversations: [] as ConversationListItem[], loading: false, markUnread }
  return { conversations: withUnread, loading, markUnread }
}
