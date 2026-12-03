// Historial de chats de la app WhatsApp Business (coexistencia). Meta lo manda
// por el webhook `history` una sola vez, despues de pedirlo con
// POST /<phone_number_id>/smb_app_data { sync_type: 'history' } en las 24 h
// siguientes a conectar el numero. Trae los chats 1 a 1 de hasta 6 meses, en
// varios webhooks (fases 0, 1 y 2, cada uno con chunk_order). Los grupos no
// vienen. Doc: developers.facebook.com/docs/whatsapp/cloud-api/webhooks/reference/history
//
// Este archivo solo interpreta el payload (sin DB) para poder probarlo con
// node --test. Lo que se guarda esta en lib/whatsapp/history.ts.
import { z } from 'zod'

const digits = z.string().regex(/^\d{6,20}$/)

const historyMessageSchema = z.looseObject({
  from: z.string().max(32).optional(),
  id: z.string().min(1).max(256),
  timestamp: z.string().max(20).optional(),
  type: z.string().max(32),
  text: z.looseObject({ body: z.string().max(8192) }).optional(),
  image: z.looseObject({ caption: z.string().max(4096).optional() }).optional(),
  video: z.looseObject({ caption: z.string().max(4096).optional() }).optional(),
  document: z
    .looseObject({ filename: z.string().max(512).optional(), caption: z.string().max(4096).optional() })
    .optional(),
})

const historyThreadSchema = z.looseObject({
  // Telefono del cliente. Meta lo omite si no lo tiene: entonces sale de context.wa_id.
  id: z.string().max(32).optional(),
  context: z.looseObject({ wa_id: z.string().max(32).optional() }).optional(),
  messages: z.array(z.unknown()).max(50_000).optional(),
})

const historyItemSchema = z.looseObject({
  metadata: z
    .looseObject({
      phase: z.number().optional(),
      chunk_order: z.number().optional(),
      progress: z.number().optional(),
    })
    .optional(),
  threads: z.array(z.unknown()).optional(),
  errors: z.array(z.looseObject({ code: z.number().optional() })).optional(),
})

// La agencia toco "No compartir chats" en el celular.
export const HISTORY_DECLINED_CODE = 2593109

export interface ImportedMessage {
  wamid: string
  role: 'user' | 'agent'
  content: string
  createdAt: string
}

export interface ImportedThread {
  phone: string
  messages: ImportedMessage[]
}

export interface ParsedHistory {
  threads: ImportedThread[]
  errorCodes: number[]
  // Para los logs: en que fase va y cuanto falta.
  chunks: { phase?: number; chunkOrder?: number; progress?: number }[]
  skippedMessages: number
}

const LABEL: Record<string, string> = {
  image: 'Imagen',
  video: 'Video',
  audio: 'Audio',
  sticker: 'Sticker',
  location: 'Ubicación',
  contacts: 'Contacto',
  // Meta manda la foto/archivo despues en otro webhook; no la descargamos.
  media_placeholder: 'Archivo',
}

function messageContent(m: z.infer<typeof historyMessageSchema>): string {
  if (m.type === 'text') return m.text?.body ?? ''
  if (m.type === 'document') {
    return `[Documento: ${m.document?.filename ?? 'archivo'}]${m.document?.caption ? ` ${m.document.caption}` : ''}`
  }
  const label = LABEL[m.type]
  if (!label) return `[${m.type}]`
  const caption = (m.type === 'image' ? m.image : m.type === 'video' ? m.video : undefined)?.caption
  return `[${label}]${caption ? ` ${caption}` : ''}`
}

// Segundos Unix como string (reloj del celular). Sin fecha valida el mensaje
// no se importa: ponerle "ahora" lo mostraria como nuevo.
function toIso(timestamp: string | undefined): string | null {
  const seconds = Number(timestamp)
  return Number.isFinite(seconds) && seconds > 0 ? new Date(seconds * 1000).toISOString() : null
}

export function parseHistory(rawItems: unknown[]): ParsedHistory {
  const out: ParsedHistory = { threads: [], errorCodes: [], chunks: [], skippedMessages: 0 }

  for (const rawItem of rawItems) {
    const item = historyItemSchema.safeParse(rawItem)
    if (!item.success) continue
    for (const e of item.data.errors ?? []) if (e.code !== undefined) out.errorCodes.push(e.code)
    const meta = item.data.metadata
    if (meta) out.chunks.push({ phase: meta.phase, chunkOrder: meta.chunk_order, progress: meta.progress })

    for (const rawThread of item.data.threads ?? []) {
      const thread = historyThreadSchema.safeParse(rawThread)
      if (!thread.success) continue
      const phone = digits.safeParse((thread.data.id ?? thread.data.context?.wa_id ?? '').replace(/\D/g, ''))
      if (!phone.success) {
        out.skippedMessages += thread.data.messages?.length ?? 0
        continue
      }

      const messages: ImportedMessage[] = []
      for (const rawMessage of thread.data.messages ?? []) {
        const m = historyMessageSchema.safeParse(rawMessage)
        const createdAt = m.success ? toIso(m.data.timestamp) : null
        if (!m.success || !createdAt) {
          out.skippedMessages++
          continue
        }
        const content = messageContent(m.data).trim()
        if (!content) {
          out.skippedMessages++
          continue
        }
        // Si `from` es el cliente, lo escribio el; si no, la agencia.
        const from = (m.data.from ?? '').replace(/\D/g, '')
        messages.push({
          wamid: m.data.id,
          role: from === phone.data ? 'user' : 'agent',
          content: content.slice(0, 8192),
          createdAt,
        })
      }
      if (messages.length > 0) {
        messages.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        out.threads.push({ phone: phone.data, messages })
      }
    }
  }

  return out
}
