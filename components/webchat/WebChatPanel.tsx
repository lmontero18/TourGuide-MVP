'use client'

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { ArrowUp, ChevronRight, X } from 'lucide-react'
import { WEB_MESSAGE_MAX, type PublicWebChat, type WebLang } from '@/lib/webchat/config'
import { WEB_TEXTS } from '@/lib/webchat/texts'
import styles from './webchat.module.css'

export interface WebChatMessage {
  id: string
  from: 'visitor' | 'bot' | 'team'
  text: string
  // Solo los del visitante mientras no llegan al servidor.
  state?: 'sending' | 'failed'
}

interface Props {
  config: PublicWebChat
  lang: WebLang
  messages: WebChatMessage[]
  // Tours para elegir: solo antes del primer mensaje.
  picking: boolean
  typing?: boolean
  note?: string | null
  draft: string
  onDraft?: (text: string) => void
  onSend?: (text: string) => void
  onOther?: () => void
  onRetry?: (id: string) => void
  onClose?: () => void
  // Cambia cuando se abre: el cursor va al campo.
  focusKey?: number
}

// El chat como lo ve el visitante. Solo dibuja: lo usan el chat de verdad
// (WebChat) y la vista previa de Configuracion.
export default function WebChatPanel(props: Props) {
  const { config, lang, messages, draft, onSend, focusKey } = props
  const t = WEB_TEXTS[lang]
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [messages.length, props.typing, props.note, focusKey])

  useEffect(() => {
    // En un celular el teclado taparia el saludo y los tours.
    if (focusKey && matchMedia('(pointer: fine)').matches) input.current?.focus()
  }, [focusKey])

  const empty = !draft.trim()
  const send = () => {
    if (!empty) onSend?.(draft.trim())
    input.current?.focus()
  }

  return (
    <section
      aria-label={t.title}
      lang={lang}
      className={styles.panel}
      style={{ '--wc': config.color, '--wc-ink': config.ink } as CSSProperties}
    >
      <header className={styles.header}>
        <span className={styles.logo} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo ya achicado en el bucket publico */}
          {config.logo ? <img src={config.logo} alt="" /> : config.initials}
        </span>
        <div className={styles.who}>
          <p className={styles.name}>{config.name}</p>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
        {props.onClose && (
          <button type="button" className={styles.close} aria-label={t.close} onClick={props.onClose}>
            <X size={22} aria-hidden="true" />
          </button>
        )}
      </header>

      <div ref={log} className={styles.log} role="log" aria-live="polite" tabIndex={0} aria-label={t.title}>
        <div className={styles.row}>
          <p className={styles.bubble}>{config.greeting[lang]}</p>
        </div>
        {props.picking && config.tours.length > 0 && (
          <div className={styles.options}>
            {config.tours.map((tour) => (
              <button key={tour} type="button" className={styles.option} onClick={() => onSend?.(t.tourMessage(tour))}>
                <span>{tour}</span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              className={styles.option}
              onClick={() => {
                props.onOther?.()
                input.current?.focus()
              }}
            >
              <span>{t.other}</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={m.id} className={`${styles.row} ${m.from === 'visitor' ? styles.mine : ''}`}>
            {m.from === 'team' && messages[i - 1]?.from !== 'team' && <span className={styles.label}>{t.team}</span>}
            <p className={`${styles.bubble} ${m.state === 'sending' ? styles.pending : ''}`}>{richText(m.text)}</p>
            {m.state === 'failed' && (
              <button type="button" className={styles.retry} onClick={() => props.onRetry?.(m.id)}>
                {t.failed}
              </button>
            )}
          </div>
        ))}
        {props.typing && (
          <div className={styles.row}>
            <p className={styles.bubble}>{t.typing}</p>
          </div>
        )}
        {props.note && <p className={styles.note}>{props.note}</p>}
      </div>

      <form
        className={styles.compose}
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <textarea
          ref={input}
          className={styles.input}
          rows={1}
          maxLength={WEB_MESSAGE_MAX}
          aria-label={t.placeholder}
          placeholder={t.placeholder}
          value={draft}
          onChange={(e) => props.onDraft?.(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send()
            }
          }}
        />
        <button type="submit" className={styles.send} aria-label={t.send} aria-disabled={empty}>
          <ArrowUp size={20} aria-hidden="true" />
        </button>
      </form>
      <footer className={styles.footer}>
        <a href="https://www.tourfy.app" target="_blank" rel="noopener">
          Powered by Tourfy
        </a>
      </footer>
    </section>
  )
}

// Links y *negritas* de WhatsApp (el bot y el equipo escriben asi). Siempre
// como nodos de React: el texto nunca se interpreta como HTML.
const PARTS = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]]|\*[^*\n]+\*)/g

function richText(text: string): ReactNode[] {
  return text.split(PARTS).map((part, i) => {
    if (i % 2 === 0) return part
    if (part.startsWith('*')) return <strong key={i}>{part.slice(1, -1)}</strong>
    return (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow">
        {part}
      </a>
    )
  })
}
