'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useWebChat } from '@/hooks/useWebChat'
import type { PublicWebChat, WebLang } from '@/lib/webchat/config'
import { WEB_TEXTS } from '@/lib/webchat/texts'
import WebChatPanel from './WebChatPanel'

interface Props {
  slug: string
  lang: WebLang
  config: PublicWebChat
}

interface Saved {
  token: string | null
  // Ultimo mensaje que vio, para el numerito del boton.
  seen: string | null
}

const storageKey = (slug: string) => `tourfy-chat:${slug}`

// El chat de verdad. Vive en un iframe que pone public/chat.js en la pagina de
// la agencia, o solo en su pestaña (el boton del correo). Dentro del iframe el
// token lo guarda la pagina de la agencia y no este dominio: los navegadores
// separan o bloquean el almacenamiento de un iframe de otro sitio, y asi otra
// pagina que lo incruste no puede abrir el chat de nadie.
export default function WebChat({ slug, lang, config }: Props) {
  const [embedded, setEmbedded] = useState(true)
  const [saved, setSaved] = useState<Saved | null>(null)
  const [open, setOpen] = useState(false)
  const [visible, setVisible] = useState(true)
  const [asking, setAsking] = useState(false)
  const [draft, setDraft] = useState('')
  const [focusKey, setFocusKey] = useState(0)
  const post = useCallback((message: Record<string, unknown>) => window.parent.postMessage(message, '*'), [])

  useEffect(() => {
    const onVisible = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisible)
    onVisible()
    if (window.parent === window) {
      // Boton del correo: el token viene en el # (no llega a ningun servidor ni
      // a los logs) y se saca de la barra de direcciones.
      const fromEmail = new URLSearchParams(location.hash.slice(1)).get('t')
      if (fromEmail) {
        // Guardado antes de borrarlo del enlace: recargar no pierde el chat.
        writeSaved(slug, { token: fromEmail, seen: null })
        history.replaceState(null, '', location.pathname + location.search)
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- solo se sabe en el navegador
      setEmbedded(false)
      setSaved(fromEmail ? { token: fromEmail, seen: null } : readSaved(slug))
      setOpen(true)
      return () => document.removeEventListener('visibilitychange', onVisible)
    }
    const onMessage = (e: MessageEvent) => {
      if (e.source !== window.parent || typeof e.data !== 'object' || !e.data) return
      if (e.data.type === 'tourfy:init') {
        const text = (v: unknown) => (typeof v === 'string' && v ? v : null)
        setSaved({ token: text(e.data.token), seen: text(e.data.seen) })
      } else if (e.data.type !== 'tourfy:open') return
      setOpen(!!e.data.open)
      if (e.data.open) setFocusKey((k) => k + 1)
    }
    window.addEventListener('message', onMessage)
    post({ type: 'tourfy:ready' })
    return () => {
      window.removeEventListener('message', onMessage)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [post, slug])

  const watching = open && visible
  const onToken = useCallback((token: string | null) => setSaved((prev) => ({ token, seen: token ? (prev?.seen ?? null) : null })), [])
  const chat = useWebChat({ slug, lang, token: saved?.token, watching, onToken })

  const lastId = chat.messages.filter((m) => !m.state).at(-1)?.id ?? null
  if (watching && saved?.token && lastId && saved.seen !== lastId) setSaved({ ...saved, seen: lastId })

  useEffect(() => {
    if (!saved) return
    if (embedded) post({ type: 'tourfy:save', ...saved })
    else writeSaved(slug, saved)
  }, [saved, embedded, post, slug])

  const seenAt = saved?.seen ? chat.messages.findIndex((m) => m.id === saved.seen) : -1
  const unread = watching ? 0 : chat.messages.slice(seenAt + 1).filter((m) => m.from !== 'visitor').length
  const shown = useRef(0)
  useEffect(() => {
    if (!embedded || shown.current === unread) return
    shown.current = unread
    post({ type: 'tourfy:unread', count: unread })
  }, [unread, embedded, post])

  const close = useCallback(() => {
    setOpen(false)
    post({ type: 'tourfy:close' })
  }, [post])
  useEffect(() => {
    if (!embedded) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [embedded, close])

  const t = WEB_TEXTS[lang]
  return (
    <WebChatPanel
      config={config}
      lang={lang}
      messages={chat.messages}
      // Con un chat guardado, esperar a que lleguen sus mensajes.
      picking={!!saved && !saved.token && !asking && chat.messages.length === 0}
      typing={chat.typing}
      note={chat.error ? t[chat.error] : chat.team ? (chat.email ? t.waiting : t.waitingNoEmail) : null}
      draft={draft}
      onDraft={setDraft}
      onSend={(text) => {
        setDraft('')
        chat.send(text)
      }}
      onOther={() => setAsking(true)}
      onRetry={chat.retry}
      onClose={embedded ? close : undefined}
      focusKey={focusKey}
    />
  )
}

// En modo privado el almacenamiento puede fallar: el chat sigue, sin guardarse.
function readSaved(slug: string): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(slug)) ?? 'null') as Partial<Saved> | null
    return { token: raw?.token ?? null, seen: raw?.seen ?? null }
  } catch {
    return { token: null, seen: null }
  }
}

function writeSaved(slug: string, saved: Saved) {
  try {
    if (saved.token) localStorage.setItem(storageKey(slug), JSON.stringify(saved))
    else localStorage.removeItem(storageKey(slug))
  } catch {
    // Sin almacenamiento.
  }
}
