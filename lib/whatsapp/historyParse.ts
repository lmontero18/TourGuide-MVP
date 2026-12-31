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

// Tarjeta de contacto compartida por WhatsApp (type 'contacts'). Llega igual
// en los mensajes del cliente, en los ecos del celular (coexistencia) y en el
// historial importado. Antes se guardaba como "[Contacto]" sin datos: visto en
// Cocos Tours el 10/12, el dueño compartio el numero de Olger desde la app y
// en el panel no se veia a quien. Sin dependencias de servidor: se testea en
// tests/sharedContact.test.mjs. Vive aca (y no en su propio archivo) porque
// los tests corren con node y este modulo no puede importar otros .ts.

export const sharedContactsSchema = z
  .array(
    z.looseObject({
      name: z
        .looseObject({
          formatted_name: z.string().max(512).optional(),
          first_name: z.string().max(512).optional(),
        })
        .optional(),
      phones: z.array(z.looseObject({ phone: z.string().max(64).optional(), wa_id: z.string().max(32).optional() })).max(10).optional(),
    })
  )
  .max(20)

type SharedContact = z.infer<typeof sharedContactsSchema>[number]

function one(c: SharedContact): string {
  const name = (c.name?.formatted_name || c.name?.first_name || '').trim()
  const phone = (c.phones ?? []).map((p) => (p.phone || (p.wa_id ? `+${p.wa_id}` : '')).trim()).find(Boolean)
  return [name, phone].filter(Boolean).join(' · ')
}

// "[Contacto: Olger · +506 8389 3336]". Sin datos validos: "[Contacto]".
export function sharedContactText(raw: unknown): string {
  const parsed = sharedContactsSchema.safeParse(raw)
  const parts = parsed.success ? parsed.data.map(one).filter(Boolean) : []
  return parts.length ? `[Contacto: ${parts.join(', ')}]` : '[Contacto]'
}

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
  // Sin validar aca: un contacto raro no debe tumbar el mensaje (sharedContactText lo valida).
  contacts: z.unknown().optional(),
  // Botones o lista que mando la agencia: solo interesa el texto (interactiveText).
  interactive: z.unknown().optional(),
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
  // Meta manda la foto/archivo despues en otro webhook; no la descargamos.
  media_placeholder: 'Archivo',
  order: 'Pedido',
}

// Tipos que no son un mensaje para leer: no se importan.
//   errors → Meta no lo puede exportar (encuestas, "ver una vez"...)
//   edit   → aviso de que se edito otro mensaje (el original ya se importa)
const SKIP = new Set(['errors', 'edit', 'unsupported'])

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})

// Texto de un mensaje con botones/lista: el cuerpo y, si es una respuesta, el
// boton que se toco. Sin texto devuelve '' (el historial se lo salta).
export function interactiveText(raw: unknown): string {
  const i = obj(raw)
  const parts = [str(obj(i.header).text), str(obj(i.body).text), str(obj(i.button_reply).title), str(obj(i.list_reply).title)]
  return parts.filter(Boolean).join('\n')
}

// Solo los nombres de los campos ("action.catalog_id"), nunca los valores: para
// saber por los logs que manda Meta sin guardar datos del cliente.
export function fieldPaths(raw: unknown, prefix = '', depth = 0): string[] {
  if (Array.isArray(raw)) return raw.length ? fieldPaths(raw[0], `${prefix}[]`, depth + 1) : [prefix]
  if (!raw || typeof raw !== 'object' || depth > 4) return prefix ? [prefix] : []
  return Object.entries(raw)
    .slice(0, 30)
    .flatMap(([key, value]) => fieldPaths(value, prefix ? `${prefix}.${key}` : key, depth + 1))
}

function messageContent(m: z.infer<typeof historyMessageSchema>): string {
  if (SKIP.has(m.type)) return ''
  if (m.type === 'text') return m.text?.body ?? ''
  if (m.type === 'interactive') return interactiveText(m.interactive)
  if (m.type === 'contacts') return sharedContactText(m.contacts)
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
