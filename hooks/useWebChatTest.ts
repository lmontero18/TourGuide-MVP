'use client'

import { useRef, useState } from 'react'
import type { WebChatMessage } from '@/components/webchat/WebChatPanel'
import type { WebLang } from '@/lib/webchat/config'

const TURNS = 30

// La prueba del bot en Configuracion > Chat web. La charla vive solo aca: cada
// mensaje manda lo hablado y el servidor no guarda nada.
export function useWebChatTest(lang: WebLang, errorText: string) {
  const [messages, setMessages] = useState<WebChatMessage[]>([])
  const [typing, setTyping] = useState(false)
  const [team, setTeam] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Si escribe otra cosa o empieza de nuevo, la respuesta en camino no vale.
  const run = useRef(0)

  const ask = async (chat: WebChatMessage[]) => {
    const id = ++run.current
    setMessages(chat)
    setError(null)
    // Ya lo tiene el equipo: el bot no contesta mas, igual que en la pagina.
    if (team) return
    setTyping(true)
    try {
      const res = await fetch('/api/web-chat-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          turns: chat.slice(-TURNS).map((m) => ({ role: m.from === 'visitor' ? 'user' : 'assistant', content: m.text })),
        }),
      })
      const result = await res.json().catch(() => ({}))
      if (id !== run.current) return
      if (!res.ok) throw new Error(result.error ?? errorText)
      setMessages([...chat, { id: crypto.randomUUID(), from: 'bot', text: result.reply }])
      setTeam(result.team)
    } catch (err) {
      if (id !== run.current) return
      // Un corte de red trae un mensaje del navegador, en su idioma.
      setError(err instanceof TypeError || !(err instanceof Error) ? errorText : err.message)
      setMessages(chat.map((m, i) => (i === chat.length - 1 ? { ...m, state: 'failed' } : m)))
    }
    setTyping(false)
  }

  return {
    messages,
    typing,
    team,
    error,
    send: (text: string) => void ask([...messages.map(sent), { id: crypto.randomUUID(), from: 'visitor', text }]),
    retry: () => void ask(messages.map(sent)),
    restart: () => {
      run.current++
      setMessages([])
      setTyping(false)
      setTeam(false)
      setError(null)
    },
  }
}

const sent = ({ id, from, text }: WebChatMessage): WebChatMessage => ({ id, from, text })
