'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { WebChatMessage } from '@/components/webchat/WebChatPanel'
import type { WebLang } from '@/lib/webchat/config'

// El visitante no tiene cuenta de Supabase, asi que no hay Realtime: se consulta
// cada pocos segundos, y mas lento cuando no pasa nada o no lo esta mirando.
const POLL_TYPING_MS = 1500
const POLL_ACTIVE_MS = 4000
const POLL_IDLE_MS = 12_000
const POLL_AWAY_MS = 30_000
const ACTIVE_FOR_MS = 3 * 60_000

interface ServerState {
  typing: boolean
  team: boolean
  // Ya dejo un correo: la respuesta le llega aunque cierre la pagina.
  email: boolean
  messages?: { id: string; from: WebChatMessage['from']; text: string }[]
}

export type WebChatError = 'limited' | 'offline' | null

export function useWebChat(opts: {
  slug: string
  lang: WebLang
  // null = este navegador no tiene chat; undefined = todavia no se sabe.
  token: string | null | undefined
  // El chat esta abierto y a la vista.
  watching: boolean
  onToken: (token: string | null) => void
}) {
  const { slug, lang, token, watching } = opts
  const url = `/api/web-chat/${encodeURIComponent(slug)}/messages`
  const [server, setServer] = useState<ServerState & { messages: WebChatMessage[] }>({
    typing: false,
    team: false,
    email: false,
    messages: [],
  })
  const [local, setLocal] = useState<WebChatMessage[]>([])
  const [error, setError] = useState<WebChatError>(null)
  // Cambia al mandar un mensaje: reinicia la espera de la consulta.
  const [nudge, setNudge] = useState(0)

  const tokenRef = useRef(token ?? null)
  const onToken = useRef(opts.onToken)
  const last = useRef<string | null>(null)
  const activeAt = useRef(0)
  const queue = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    onToken.current = opts.onToken
  })
  useEffect(() => {
    if (token) tokenRef.current = token
  }, [token])

  useEffect(() => {
    if (!token) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout>

    const poll = async () => {
      let wait = POLL_IDLE_MS
      try {
        const query = new URLSearchParams({ seen: watching ? '1' : '0', ...(last.current ? { last: last.current } : {}) })
        const res = await fetch(`${url}?${query}`, { headers: { Authorization: `Bearer ${tokenRef.current}` }, cache: 'no-store' })
        if (stopped) return
        if (res.status === 401 || res.status === 404) {
          // El chat vencio o la agencia lo apago: se empieza de cero.
          tokenRef.current = null
          last.current = null
          setServer({ typing: false, team: false, email: false, messages: [] })
          onToken.current(null)
          return
        }
        if (!res.ok) throw new Error(String(res.status))
        const state = (await res.json()) as ServerState
        if (stopped) return
        const messages = state.messages
        if (messages) {
          last.current = messages.at(-1)?.id ?? null
          activeAt.current = Date.now()
          const ids = new Set(messages.map((m) => m.id))
          setLocal((prev) => prev.filter((m) => !ids.has(m.id)))
        }
        setServer((prev) => ({ ...state, messages: messages ?? prev.messages }))
        setError((prev) => (prev === 'offline' ? null : prev))
        wait = state.typing ? POLL_TYPING_MS : Date.now() - activeAt.current < ACTIVE_FOR_MS ? POLL_ACTIVE_MS : POLL_IDLE_MS
      } catch {
        if (stopped) return
        setError((prev) => prev ?? 'offline')
      }
      timer = setTimeout(poll, watching ? wait : POLL_AWAY_MS)
    }
    void poll()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [token, url, watching, nudge])

  const post = useCallback(
    async (id: string, text: string) => {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(tokenRef.current ? { Authorization: `Bearer ${tokenRef.current}` } : {}),
          },
          body: JSON.stringify({ text, lang }),
        })
        const body = (await res.json().catch(() => ({}))) as { id?: string; token?: string; error?: string }
        if (!res.ok || !body.id) {
          setError(res.status === 429 ? 'limited' : null)
          throw new Error(body.error ?? String(res.status))
        }
        const saved = body.id
        setLocal((prev) => prev.map((m) => (m.id === id ? { ...m, id: saved, state: undefined } : m)))
        setServer((prev) => ({ ...prev, typing: !prev.team }))
        setError(null)
        activeAt.current = Date.now()
        if (body.token) {
          tokenRef.current = body.token
          onToken.current(body.token)
        }
        setNudge((n) => n + 1)
      } catch {
        setLocal((prev) => prev.map((m) => (m.id === id ? { ...m, state: 'failed' } : m)))
      }
    },
    [url, lang]
  )

  // De a uno: el primero crea el chat y los demas usan su token.
  const enqueue = useCallback(
    (id: string, text: string) => {
      queue.current = queue.current.then(() => post(id, text))
    },
    [post]
  )

  const send = useCallback(
    (text: string) => {
      const id = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`
      setLocal((prev) => [...prev, { id, from: 'visitor', text, state: 'sending' }])
      enqueue(id, text)
    },
    [enqueue]
  )

  const retry = useCallback(
    (id: string) => {
      const failed = local.find((m) => m.id === id)
      if (!failed) return
      setLocal((prev) => prev.map((m) => (m.id === id ? { ...m, state: 'sending' } : m)))
      enqueue(id, failed.text)
    },
    [local, enqueue]
  )

  return { messages: [...server.messages, ...local], typing: server.typing, team: server.team, email: server.email, error, send, retry }
}
