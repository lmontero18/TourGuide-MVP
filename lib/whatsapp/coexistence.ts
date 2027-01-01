import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import type { Logger } from '@/lib/logger'
import { orgHasFeature } from '@/lib/features'
import { refreshLead } from '@/lib/leads/sync'
import { isAppAutoReply } from './autoReply'
import { STICKER_CONTENT, noticeContent } from './placeholders'
import { applyReaction } from './reactions'
import { fieldPaths, interactiveText, sharedContactText } from './historyParse'

// Coexistencia (CODE-190): el numero de la agencia sigue en la app WhatsApp
// Business del celular y a la vez conectado a Tourfy. Meta manda por webhook
// lo que pasa en el celular:
// - smb_message_echoes: mensajes que la agencia envia desde la app.
// - smb_app_state_sync: contactos de la agenda del celular.
// Doc: developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users

const digits = z.string().regex(/^\d{6,20}$/)
const caption = z
  .looseObject({ id: z.string().max(256).optional(), caption: z.string().max(4096).optional() })
  .optional()

// Un echo tiene la forma de un mensaje entrante, pero `to` es el cliente y
// `from` el numero de la agencia.
export const messageEchoSchema = z.looseObject({
  to: digits,
  id: z.string().min(1).max(256),
  type: z.string().max(32),
  timestamp: z.string().max(20).optional(),
  text: z.looseObject({ body: z.string().max(8192) }).optional(),
  image: caption,
  video: caption,
  document: z
    .looseObject({
      id: z.string().max(256).optional(),
      filename: z.string().max(512).optional(),
      caption: z.string().max(4096).optional(),
      mime_type: z.string().max(128).optional(),
    })
    .optional(),
  sticker: z.looseObject({ id: z.string().max(256).optional() }).optional(),
  audio: z.looseObject({ id: z.string().max(256).optional(), mime_type: z.string().max(128).optional() }).optional(),
  // Sin validar aca: un contacto raro no debe tumbar el eco (sharedContactText lo valida).
  contacts: z.unknown().optional(),
  // Productos del catalogo, botones o lista: solo interesa el texto (interactiveText).
  interactive: z.unknown().optional(),
  reaction: z.looseObject({ message_id: z.string().max(256).optional(), emoji: z.string().max(64).optional() }).optional(),
})

export const stateSyncItemSchema = z.looseObject({
  type: z.string().max(32),
  action: z.string().max(16).optional(),
  contact: z
    .looseObject({
      full_name: z.string().max(512).optional(),
      first_name: z.string().max(512).optional(),
      phone_number: z.string().max(32),
    })
    .optional(),
})

type MessageEcho = z.infer<typeof messageEchoSchema>

// Lo que se lee del contenido: sirve igual para un eco y para un archivo del historial.
export const echoBodySchema = messageEchoSchema.omit({ to: true })
type EchoBody = z.infer<typeof echoBodySchema>

const PLACEHOLDER: Record<string, string> = {
  image: 'Imagen',
  video: 'Video',
  audio: 'Audio',
  sticker: 'Sticker',
  location: 'Ubicación',
}

// Codigo del producto (interactive.action.product_retailer_id, como en los
// mensajes de un solo producto). Se guarda para poder buscar su nombre despues.
const productSchema = z.looseObject({ action: z.looseObject({ product_retailer_id: z.string().min(1).max(256) }) })

function productCode(raw: unknown): string | null {
  const parsed = productSchema.safeParse(raw)
  return parsed.success ? parsed.data.action.product_retailer_id : null
}

export function echoContent(echo: EchoBody): string {
  if (echo.type === 'text') return echo.text?.body ?? ''
  if (echo.type === 'contacts') return sharedContactText(echo.contacts)
  // Sin texto queda "[interactive]": el chat lo muestra con palabras y junta los seguidos.
  if (echo.type === 'interactive') {
    const text = interactiveText(echo.interactive)
    if (text) return text
    const sku = productCode(echo.interactive)
    return sku ? `[product] ${sku}` : '[interactive]'
  }
  const notice = noticeContent(echo)
  if (notice) return notice
  if (echo.type === 'document') {
    const doc = echo.document
    return `[Documento: ${doc?.filename ?? 'archivo'}]${doc?.caption ? `\n${doc.caption}` : ''}`
  }
  const label = PLACEHOLDER[echo.type]
  if (!label) return `[${echo.type}]`
  const text = (echo.type === 'image' ? echo.image : echo.type === 'video' ? echo.video : undefined)?.caption
  return `[${label}]${text ? ` ${text}` : ''}`
}

// Meta manda segundos Unix como string. Si no viene o no es valido, ahora.
function echoTimestamp(echo: MessageEcho): string {
  const seconds = Number(echo.timestamp)
  return Number.isFinite(seconds) && seconds > 0
    ? new Date(seconds * 1000).toISOString()
    : new Date().toISOString()
}

// La agencia le escribio a un cliente desde el celular. El mensaje entra al
// inbox como de un agente y el bot se pausa en esa conversacion: alguien del
// equipo esta atendiendo, igual que al tomar el control desde el panel. Sin
// agente asignado (no sabemos quien tenia el celular).
// Excepcion (flag appAutoReplies): la bienvenida o el mensaje de ausencia que
// manda la app sola entra al inbox pero no pausa el bot (ver autoReply.ts).
export async function applyMessageEchoes(
  service: SupabaseClient,
  orgId: string,
  rawEchoes: unknown[],
  log: Logger
) {
  const touched = new Set<string>()
  for (const raw of rawEchoes) {
    const parsed = messageEchoSchema.safeParse(raw)
    if (!parsed.success) {
      log.warn('message echo failed validation — skipped', { issues: parsed.error.issues })
      continue
    }
    const echo = parsed.data

    // Idempotencia por wamid, igual que los mensajes entrantes.
    const { data: dupe } = await service
      .from('messages')
      .select('id')
      .eq('wa_message_id', echo.id)
      .maybeSingle()
    if (dupe) continue

    // Reaccion desde el celular: va sobre el mensaje y no pausa el bot.
    if (
      echo.type === 'reaction' &&
      (await orgHasFeature(service, orgId, 'messageReactions')) &&
      (await applyReaction(service, orgId, 'agent', echo.reaction, log))
    ) {
      continue
    }

    const sentAt = echoTimestamp(echo)

    const { data: contact } = await service
      .from('contacts')
      // Sin last_seen_at: marca cuando escribio el cliente, no la agencia.
      .upsert({ org_id: orgId, phone: echo.to }, { onConflict: 'org_id,phone' })
      .select('id')
      .single()
    if (!contact) continue

    const latestConversation = async () => {
      const { data } = await service
        .from('conversations')
        .select('id')
        .eq('org_id', orgId)
        .eq('contact_id', contact.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      return data
    }
    let existing = await latestConversation()
    const content = echoContent(echo).slice(0, 8192)
    // La doc de Meta no dice que trae un producto del catalogo en un eco. Con los
    // campos en el log se puede llegar a mostrar el nombre del producto.
    if (content === '[interactive]') {
      log.info('interactive echo without text', { wamid: echo.id, fields: fieldPaths(echo.interactive) })
    }

    if (echo.type === 'text' && (await orgHasFeature(service, orgId, 'appAutoReplies'))) {
      // Cliente nuevo: la conversacion la crea su mensaje, que a veces llega
      // despues del eco.
      if (!existing) {
        await sleep(NEW_CONVERSATION_WAIT_MS)
        existing = await latestConversation()
      }
      const auto = existing
        ? await isAppAutoReply(service, orgId, existing.id, content, sentAt).catch((error) => {
            log.error('app auto-reply check failed', { error, wamid: echo.id })
            return false
          })
        : false
      if (existing && auto) {
        log.info('app auto-reply echo: bot not paused', { conversation_id: existing.id })
        await insertEcho(service, existing.id, echo.id, content, sentAt, log)
        continue
      }
    }

    // Resuelta, eliminada o esperando agente: la agencia la esta atendiendo,
    // vuelve al inbox como abierta y con el bot pausado.
    const fields = { status: 'open', bot_active: false, deleted_at: null, last_message_at: sentAt }
    const { data: conversation, error: convError } = existing
      ? await service.from('conversations').update(fields).eq('id', existing.id).select('id').single()
      : await service
          .from('conversations')
          .insert({ org_id: orgId, contact_id: contact.id, ...fields })
          .select('id')
          .single()
    if (convError || !conversation) {
      log.error('message echo: conversation upsert failed', { error: convError, wamid: echo.id })
      continue
    }

    const media = await echoMedia(service, orgId, echo, log)
    await insertEcho(service, conversation.id, echo.id, media?.content ?? content, sentAt, log, media)
    // Lo que la agencia acuerda desde el celular tambien va a la ficha, y es
    // donde suele confirmar la reserva. Sin lead abierto no crea uno.
    touched.add(conversation.id)
  }
  for (const id of touched) await refreshLead(service, id, { onlyOpen: true })
}

interface EchoMedia {
  content: string
  mediaPath: string
  mediaType: 'image' | 'document' | 'audio' | 'sticker'
}

// Foto, sticker, audio o documento que la agencia manda desde el celular: se guarda para
// verlo en el chat, igual que lo que manda el cliente. Visto en Cocos el
// 10/12: en el panel solo se veia "[Imagen]". Si algo falla queda el marcador.
export async function echoMedia(service: SupabaseClient, orgId: string, echo: EchoBody, log: Logger): Promise<EchoMedia | null> {
  const imageId = echo.type === 'image' ? echo.image?.id : echo.type === 'sticker' ? echo.sticker?.id : undefined
  const doc = echo.type === 'document' ? echo.document : undefined
  const audio = echo.type === 'audio' ? echo.audio : undefined
  if (!imageId && !doc?.id && !audio?.id) return null
  try {
    const { getMessagingToken } = await import('@/lib/whatsapp/token')
    const tok = getMessagingToken()
    if (!tok) return null
    const { storeChatDocument, storeChatPhoto } = await import('@/lib/whatsapp/media')
    if (echo.type === 'sticker' && echo.sticker?.id && (await orgHasFeature(service, orgId, 'stickers'))) {
      const { storeChatSticker } = await import('@/lib/whatsapp/media')
      const mediaPath = await storeChatSticker(service, orgId, echo.sticker.id, tok)
      return mediaPath ? { content: STICKER_CONTENT, mediaPath, mediaType: 'sticker' } : null
    }
    if (imageId) {
      const mediaPath = await storeChatPhoto(service, orgId, imageId, tok)
      // "[image]": el chat muestra solo la foto (mismo marcador que las que manda un agente).
      return mediaPath ? { content: echo.image?.caption?.trim() || '[image]', mediaPath, mediaType: 'image' } : null
    }
    if (audio?.id) {
      if (!(await orgHasFeature(service, orgId, 'chatAudio'))) return null
      const { storeChatAudio } = await import('@/lib/whatsapp/media')
      const mediaPath = await storeChatAudio(service, orgId, audio.id, audio.mime_type, tok)
      // "[audio]": el chat muestra solo el reproductor.
      return mediaPath ? { content: '[audio]', mediaPath, mediaType: 'audio' } : null
    }
    if (doc?.id) {
      const mediaPath = await storeChatDocument(service, orgId, doc, tok)
      return mediaPath ? { content: echoContent(echo), mediaPath, mediaType: 'document' } : null
    }
  } catch (error) {
    log.warn('message echo media failed', { error, wamid: echo.id })
  }
  return null
}

const NEW_CONVERSATION_WAIT_MS = 5_000
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function insertEcho(
  service: SupabaseClient,
  conversationId: string,
  wamid: string,
  content: string,
  sentAt: string,
  log: Logger,
  media?: EchoMedia | null
) {
  const { error: insertError } = await service.from('messages').insert({
    conversation_id: conversationId,
    role: 'agent',
    content,
    from_bot: false,
    media_url: media?.mediaPath ?? null,
    media_type: media?.mediaType ?? null,
    wa_message_id: wamid,
    delivery_status: 'sent',
    created_at: sentAt,
  })
  // 23505: un reintento concurrente de Meta ya lo inserto.
  if (insertError && insertError.code !== '23505') {
    log.error('message echo insert failed', { error: insertError, conversation_id: conversationId, wamid })
  }
}

// Contactos de la agenda del celular. Solo completa el nombre de contactos sin
// nombre y agrega los nuevos; nunca borra (un 'remove' en el celular no debe
// tocar contactos con conversaciones en Tourfy).
export async function applyContactSync(
  service: SupabaseClient,
  orgId: string,
  rawItems: unknown[],
  log: Logger
) {
  const names = new Map<string, string>()
  for (const raw of rawItems) {
    const parsed = stateSyncItemSchema.safeParse(raw)
    if (!parsed.success || parsed.data.type !== 'contact' || parsed.data.action === 'remove') continue
    const contact = parsed.data.contact
    if (!contact) continue
    // Mismo formato que manda Meta en los mensajes: solo digitos, sin '+'.
    const phone = contact.phone_number.replace(/\D/g, '')
    const name = (contact.full_name || contact.first_name)?.trim()
    if (/^\d{6,20}$/.test(phone) && name) names.set(phone, name.slice(0, 256))
  }
  if (names.size === 0) return

  // Una agenda puede traer miles de contactos: de a lotes para no pasarnos
  // del largo de URL del filtro .in().
  const phones = [...names.keys()]
  let inserted = 0
  for (let i = 0; i < phones.length; i += CONTACT_BATCH) {
    const batch = phones.slice(i, i + CONTACT_BATCH)
    const { data: existing, error } = await service
      .from('contacts')
      .select('id, phone, name')
      .eq('org_id', orgId)
      .in('phone', batch)
    if (error) {
      log.error('contact sync: lookup failed', { error })
      return
    }

    const known = new Set((existing ?? []).map((c) => c.phone as string))
    const toInsert = batch
      .filter((phone) => !known.has(phone))
      .map((phone) => ({ org_id: orgId, phone, name: names.get(phone) }))
    if (toInsert.length > 0) {
      const { error: insertError } = await service
        .from('contacts')
        .upsert(toInsert, { onConflict: 'org_id,phone', ignoreDuplicates: true })
      if (insertError) log.error('contact sync: insert failed', { error: insertError })
      else inserted += toInsert.length
    }

    for (const c of existing ?? []) {
      if (c.name) continue
      const { error: updateError } = await service
        .from('contacts')
        .update({ name: names.get(c.phone as string) })
        .eq('id', c.id)
      if (updateError) log.warn('contact sync: name update failed', { error: updateError, contact_id: c.id })
    }
  }

  log.info('contact sync applied', { received: names.size, inserted })
}

const CONTACT_BATCH = 200
