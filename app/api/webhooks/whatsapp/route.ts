import { NextRequest, NextResponse, after } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import { PAYMENT_ERROR_CODE, clearPaymentFailed, markPaymentFailed } from '@/lib/whatsapp/billing'
import { ensureOpenLead, refreshLead } from '@/lib/leads/sync'
import { classifyKnownContact, isBusinessContact } from '@/lib/contacts/business'
import { sharedContactText } from '@/lib/whatsapp/historyParse'
import { applyDeliveryStatus } from '@/lib/whatsapp/delivery'
import { applyReaction } from '@/lib/whatsapp/reactions'
import { notifyTemplateStatus } from '@/lib/whatsapp/templateStatus'
import { detectAbuse, type AbuseReason } from '@/lib/bot/abuse'
import { recentAgent } from '@/lib/conversations/recentAgent'
import { applyContactSync, applyMessageEchoes } from '@/lib/whatsapp/coexistence'
import { applyHistory } from '@/lib/whatsapp/history'
import { applyHistoryMedia } from '@/lib/whatsapp/historyMedia'

// ~10 min de nota de voz en opus. Mas largo no se manda a Whisper (costo).
const MAX_AUDIO_BYTES = 2.5 * 1024 * 1024
import { verifyWebhookSignature } from '@/lib/whatsapp/verify'
import {
  webhookPayloadSchema,
  webhookMessageSchema,
  type WebhookPayload,
} from '@/lib/whatsapp/schemas'
import { checkRateLimit } from '@/lib/ratelimit'
import { createLogger } from '@/lib/logger'
import { DEFAULT_TIMEZONE, isOpenNow } from '@/lib/bot/businessHours'
import type { BotConfig } from '@/types'
import { hasFeature, orgHasFeature, type OrgFeatureFlags } from '@/lib/features'
import {
  isPlaceholder,
  noticeContent,
  orderContent,
  reactionContent,
  replacesUnsupported,
  UNSUPPORTED_CONTENT,
  UNSUPPORTED_TYPE,
  unsupportedReason,
} from '@/lib/whatsapp/placeholders'
import { detailedOrderContent, parseOrder, type OrderData } from '@/lib/whatsapp/order'
import { nameOrder } from '@/lib/whatsapp/catalogProducts'
import { orderNote } from '@/lib/bot/pending'
import { askBot } from '@/lib/bot/askBot'
import { resumeBot, type ResumedChat } from '@/lib/bot/resumeBot'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

const baseLog = createLogger({ route: 'webhooks/whatsapp' })

// GET — Webhook verification (Meta sends a challenge when registering)
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  if (mode === 'subscribe' && token === process.env.META_WEBHOOK_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 })
  }

  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}

// POST — Receive incoming messages
export async function POST(request: NextRequest) {
  // Sin secret no hay forma de autenticar a Meta — fallar cerrado y alertar.
  // (Antes se usaba META_APP_SECRET! y un env vacío tiraba 500 por crash.)
  const appSecret = process.env.META_APP_SECRET
  if (!appSecret) {
    baseLog.error('META_APP_SECRET not configured')
    Sentry.captureMessage('META_APP_SECRET missing', {
      level: 'fatal',
      tags: { route: 'webhooks/whatsapp' },
    })
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 })
  }

  const rawBody = await request.text()

  // Validate signature
  const signature = request.headers.get('x-hub-signature-256')
  if (!signature || !verifyWebhookSignature(rawBody, signature, appSecret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  // Payload inválido → 200 igual: nunca responder 4xx a tráfico ya firmado
  // por Meta — reintenta con backoff y termina deshabilitando el webhook.
  let body: WebhookPayload
  try {
    const parsed = webhookPayloadSchema.safeParse(JSON.parse(rawBody))
    if (!parsed.success) {
      baseLog.warn('webhook payload failed validation', { issues: parsed.error.issues })
      Sentry.captureMessage('webhook payload failed validation', {
        level: 'warning',
        tags: { route: 'webhooks/whatsapp' },
      })
      return NextResponse.json({ status: 'invalid_payload' }, { status: 200 })
    }
    body = parsed.data
  } catch {
    baseLog.warn('webhook body is not valid JSON')
    return NextResponse.json({ status: 'invalid_payload' }, { status: 200 })
  }

  // Rate limit por phone_number_id. Excedido → 200 + drop, no 429: non-2xx
  // sostenido hace que Meta reintente (thundering herd) y pueda deshabilitar
  // la suscripción. La firma ya validó, el drop solo afecta al número que
  // floodea. Redis caído → fail open (ver lib/ratelimit.ts).
  const phoneNumberIds = [
    ...new Set(
      (body.entry ?? [])
        .flatMap((entry) => entry.changes ?? [])
        // El historial del celular llega en muchos webhooks seguidos una sola
        // vez: no cuenta para el limite (si se corta, no se puede pedir de nuevo).
        .filter((change) => change.field !== 'history')
        .map((change) => change.value?.metadata?.phone_number_id)
        .filter((id): id is string => !!id)
    ),
  ]
  if (phoneNumberIds.length > 0) {
    const results = await Promise.all(
      phoneNumberIds.map(async (id) => ({ id, allowed: await checkRateLimit('webhook', id) }))
    )
    const blocked = new Set(results.filter((r) => !r.allowed).map((r) => r.id))
    if (blocked.size > 0) {
      baseLog.warn('webhook rate limited', { phone_number_ids: [...blocked] })
      Sentry.captureMessage('webhook rate limited', {
        level: 'warning',
        tags: { route: 'webhooks/whatsapp' },
        extra: { phone_number_ids: [...blocked] },
      })
      if (blocked.size === phoneNumberIds.length) {
        return NextResponse.json({ status: 'rate_limited' }, { status: 200 })
      }
      // Batch mixto (raro — Meta suele mandar un solo número por webhook):
      // se descartan solo los changes del número bloqueado, el resto sigue.
      body = {
        ...body,
        entry: (body.entry ?? []).map((entry) => ({
          ...entry,
          changes: (entry.changes ?? []).filter(
            (change) =>
              change.field === 'history' || !blocked.has(change.value?.metadata?.phone_number_id ?? '')
          ),
        })),
      }
    }
  }

  // Responder 200 de inmediato y procesar despues de enviar la respuesta —
  // descargas/vision pueden tardar y Meta reintenta si el webhook demora.
  after(async () => {
    try {
      await processWebhook(body)
    } catch (error) {
      // Red de seguridad: los errores por-mensaje ya se capturan adentro con
      // org_id. Meta ya recibio 200, asi que nadie reintenta — sin esta
      // captura el error muere en los logs de Vercel sin alerta.
      baseLog.error('webhook processing failed', { error })
      Sentry.captureException(error, { tags: { route: 'webhooks/whatsapp' } })
      await Sentry.flush(2000)
    }
  })

  return NextResponse.json({ status: 'ok' }, { status: 200 })
}

async function processWebhook(body: WebhookPayload) {
  const supabase = getServiceClient()
  const entries = body.entry
  if (!entries) return

  for (const entry of entries) {
    const changes = entry.changes
    if (!changes) continue

    for (const change of changes) {
      const value = change.value
      if (!value) continue

      // Meta aprobo o rechazo una plantilla (campo del webhook
      // message_template_status_update, hay que suscribirlo en la app de Meta).
      if (change.field === 'message_template_status_update') {
        await notifyTemplateStatus(supabase, {
          wabaId: entry.id,
          event: value.event,
          name: value.message_template_name,
          language: value.message_template_language,
          templateId: value.message_template_id,
          reason: value.reason,
        }, baseLog).catch((error) => baseLog.warn('template status notify failed', { error }))
        continue
      }

      // La agencia desconecto Tourfy desde la app WhatsApp Business (Ajustes →
      // Cuenta → Plataforma de negocios). El numero queda sin bot: se marca
      // inactivo y se avisa, porque desde el panel no se ve que paso.
      if (change.field === 'account_update' && value.event === 'PARTNER_REMOVED' && entry.id) {
        const { data: removed } = await supabase
          .from('whatsapp_accounts')
          .update({ status: 'inactive' })
          .eq('waba_id', entry.id)
          .select('org_id')
        for (const acc of removed ?? []) {
          baseLog.warn('WhatsApp partner removed by the business', { org_id: acc.org_id, waba_id: entry.id })
          Sentry.captureMessage('WhatsApp partner removed', {
            level: 'warning',
            tags: { route: 'webhooks/whatsapp', org_id: acc.org_id },
          })
        }
        continue
      }

      // Historial del celular (coexistencia). Va antes que todo lo demas: Meta
      // manda las fotos del historial en un webhook `history` con la forma de
      // un mensaje entrante, y si llegara al flujo normal el bot le
      // contestaria a clientes de hace meses (ver historyMedia.ts).
      if (change.field === 'history') {
        const phoneNumberId = value.metadata?.phone_number_id
        const historyMedia = [...(value.messages ?? []), ...(value.message_echoes ?? [])]
        if ((!value.history && historyMedia.length === 0) || !phoneNumberId) continue
        const { data: account } = await supabase
          .from('whatsapp_accounts')
          .select('org_id')
          .eq('phone_number_id', phoneNumberId)
          .maybeSingle()
        if (!account) {
          baseLog.warn('history event for unknown phone_number_id', { phone_number_id: phoneNumberId })
          continue
        }
        const log = baseLog.child({ org_id: account.org_id })
        if (!(await orgHasFeature(supabase, account.org_id, 'historyImport'))) {
          log.info('history event ignored: historyImport off for org')
          continue
        }
        if (value.history) await applyHistory(supabase, account.org_id, value.history, log)
        if (historyMedia.length > 0) await applyHistoryMedia(supabase, account.org_id, historyMedia, log)
        continue
      }

      // Coexistencia (CODE-190): lo que la agencia hace en la app del celular.
      if (value.message_echoes || value.state_sync) {
        const phoneNumberId = value.metadata?.phone_number_id
        if (!phoneNumberId) continue
        const { data: account } = await supabase
          .from('whatsapp_accounts')
          .select('org_id')
          .eq('phone_number_id', phoneNumberId)
          .maybeSingle()
        if (!account) {
          baseLog.warn('coexistence event for unknown phone_number_id', { phone_number_id: phoneNumberId })
          continue
        }
        const log = baseLog.child({ org_id: account.org_id })
        if (value.message_echoes) await applyMessageEchoes(supabase, account.org_id, value.message_echoes, log)
        if (value.state_sync) await applyContactSync(supabase, account.org_id, value.state_sync, log)
        continue
      }

      const metadata = value.metadata
      const messages = value.messages
      const contactsPayload = value.contacts

      // El bot envia desde n8n directo a Meta: un rechazo por falta de pago
      // solo nos llega como status 'failed' 131042 en este webhook.
      const paymentFailed = value.statuses?.some(
        (s) => s.status === 'failed' && s.errors?.some((e) => e.code === PAYMENT_ERROR_CODE)
      )
      if (metadata?.phone_number_id && paymentFailed) {
        await markPaymentFailed(supabase, { phoneNumberId: metadata.phone_number_id }, baseLog)
      }
      // Estado de entrega de cada mensaje que enviamos (enviado, entregado,
      // leido o fallido con su codigo): se ve en la burbuja del chat.
      for (const status of value.statuses ?? []) {
        await applyDeliveryStatus(supabase, status, baseLog)
      }
      const billableDelivered = value.statuses?.some(
        (s) => (s.status === 'delivered' || s.status === 'read') && s.pricing?.billable === true
      )
      if (metadata?.phone_number_id && billableDelivered && !paymentFailed) {
        await clearPaymentFailed(supabase, metadata.phone_number_id)
      }

      if (!metadata?.phone_number_id || !messages) continue

      // Find org by phone_number_id
      const { data: waAccount } = await supabase
        .from('whatsapp_accounts')
        .select('org_id, phone_number_id')
        .eq('phone_number_id', metadata.phone_number_id)
        .single()

      if (!waAccount) {
        baseLog.warn('no WhatsApp account for phone_number_id', {
          phone_number_id: metadata.phone_number_id,
        })
        continue
      }

      const log = baseLog.child({ org_id: waAccount.org_id })

      // Map wa_id -> profile name from the webhook contacts array
      const nameByWaId = new Map<string, string>()
      for (const c of contactsPayload ?? []) {
        if (c.wa_id && c.profile?.name) nameByWaId.set(c.wa_id, c.profile.name.slice(0, 256))
      }

      for (const rawMessage of messages) {
        // Validación por mensaje: uno malformado se saltea sin descartar el
        // resto del batch.
        const parsedMessage = webhookMessageSchema.safeParse(rawMessage)
        if (!parsedMessage.success) {
          log.warn('inbound message failed validation — skipped', {
            issues: parsedMessage.error.issues,
          })
          continue
        }
        const message = parsedMessage.data

        const from = message.from
        const type = message.type
        const messageId = message.id
        const profileName = nameByWaId.get(from) ?? null

        // Idempotencia: Meta reintenta la entrega si no recibe 200 a tiempo.
        // Si ya procesamos este wamid, no reinsertar ni volver a subir media.
        // Excepcion: el mensaje de verdad que llega despues de su aviso
        // "[unsupported]" sigue y lo reemplaza (ver replacesUnsupported).
        if (messageId) {
          const { data: dupe } = await supabase
            .from('messages')
            .select('id, content')
            .eq('wa_message_id', messageId)
            .maybeSingle()
          if (dupe && !replacesUnsupported(dupe.content, type)) continue
        }
        if (type === UNSUPPORTED_TYPE) {
          log.info('unsupported message', { wamid: messageId, ...unsupportedReason(message) })
        }

        // Reaccion: va sobre el mensaje, no es uno nuevo (no reabre el chat, no
        // cuenta como sin leer). Si no tenemos ese mensaje, sigue como antes.
        if (
          type === 'reaction' &&
          (await orgHasFeature(supabase, waAccount.org_id, 'messageReactions')) &&
          (await applyReaction(supabase, waAccount.org_id, 'client', message.reaction, log))
        ) {
          continue
        }

        // Extract text content
        let content = ''
        let mediaPath: string | null = null
        let mediaType: string | null = null
        // Tipo de medio que el bot no puede ver completo: agrega una guia al
        // system prompt para que responda con naturalidad (ver abajo).
        let mediaNote: string | null = null
        let order: OrderData | null = null
        if (type === 'text') {
          content = message.text?.body ?? ''
        } else if (type === 'interactive') {
          content = message.interactive?.button_reply?.title ?? message.interactive?.list_reply?.title ?? `[${type}]`
        } else if (type === 'audio') {
          try {
            const { getMessagingToken } = await import('@/lib/whatsapp/token')
            const tok = getMessagingToken()
            const audioId = message.audio?.id
            if (audioId && tok) {
              const mediaRes = await fetch(
                `https://graph.facebook.com/v21.0/${audioId}`,
                { headers: { Authorization: `Bearer ${tok}`, 'User-Agent': 'Tourfy/1.0 (+https://www.tourfy.app)' }, signal: AbortSignal.timeout(10_000) }
              )
              const mediaData = await mediaRes.json() as { url?: string; mime_type?: string }
              if (mediaData.url) {
                const audioRes = await fetch(mediaData.url, {
                  headers: { Authorization: `Bearer ${tok}`, 'User-Agent': 'Tourfy/1.0 (+https://www.tourfy.app)' },
                  signal: AbortSignal.timeout(20_000),
                })
                const audioBuffer = await audioRes.arrayBuffer()
                // Guardar el audio para escucharlo en el chat (el mismo archivo
                // que se transcribe, sin otra descarga). Si falla, queda el texto.
                if (await orgHasFeature(supabase, waAccount.org_id, 'chatAudio')) {
                  const { storeChatAudioFile } = await import('@/lib/whatsapp/media')
                  mediaPath = await storeChatAudioFile(
                    supabase,
                    waAccount.org_id,
                    Buffer.from(audioBuffer),
                    message.audio?.mime_type ?? mediaData.mime_type
                  ).catch((error) => {
                    log.warn('audio store failed', { error, wamid: messageId })
                    return null
                  })
                  if (mediaPath) mediaType = 'audio'
                }
                // Tope de costo: una nota de voz de >~10 min (opus ~240 KB/min)
                // no se transcribe; entra como [Audio largo] y el bot pide que
                // lo resuma por escrito o pasa a un agente.
                if (audioBuffer.byteLength > MAX_AUDIO_BYTES) {
                  log.info('audio too long, skipped transcription', { bytes: audioBuffer.byteLength, wamid: messageId })
                  content = '[Audio largo]'
                  mediaNote = 'una nota de voz muy larga que no se puede escuchar'
                } else {
                  const { OpenAI } = await import('openai')
                  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
                  const transcript = await openai.audio.transcriptions.create({
                    file: new File([audioBuffer], 'audio.ogg', { type: 'audio/ogg' }),
                    model: 'whisper-1',
                  })
                  content = transcript.text
                }
              }
            }
          } catch (error) {
            // Fallback: el mensaje entra igual como [audio], pero sin log el
            // fallo de transcripcion (token, Whisper, timeout) era invisible.
            log.warn('audio transcription failed', { error, wamid: messageId })
            content = '[audio]'
          }
        } else if (type === 'image') {
          mediaType = 'image'
          // "[Imagen]" (mayuscula) SI va al bot: si el procesamiento falla, el
          // bot igual responde en vez de quedarse callado (antes "[image]").
          content = '[Imagen]'
          mediaNote = 'una imagen'
          const image = message.image
          const parts: string[] = []
          if (image?.caption) parts.push(image.caption)
          try {
            const { getMessagingToken } = await import('@/lib/whatsapp/token')
            const tok = getMessagingToken()
            if (image?.id && tok) {
              const { downloadMedia, compressImage, describeImage, storeChatImage } =
                await import('@/lib/whatsapp/media')
              const original = await downloadMedia(image.id, tok)
              if (original) {
                const webp = await compressImage(original)
                mediaPath = await storeChatImage(supabase, waAccount.org_id, webp)
                const description = await describeImage(webp)
                parts.push(description ? `[Imagen: ${description}]` : '[Imagen]')
              } else {
                Sentry.captureMessage('inbound image download failed', {
                  level: 'error',
                  tags: { route: 'webhooks/whatsapp', org_id: waAccount.org_id },
                })
              }
            }
          } catch (error) {
            log.error('inbound image processing failed', { error, wamid: messageId })
            Sentry.captureException(error, {
              tags: { route: 'webhooks/whatsapp', org_id: waAccount.org_id },
            })
          }
          if (!parts.some((p) => p.startsWith('[Imagen'))) parts.push('[Imagen]')
          content = parts.join(' ')
        } else if (type === 'sticker') {
          // Un sticker es una imagen webp: se describe con el mismo camino que
          // las imagenes para que el bot pueda reaccionar ("[Sticker: pulgar
          // arriba]") en vez de quedarse callado.
          mediaType = 'image'
          content = '[Sticker]'
          mediaNote = 'un sticker'
          try {
            const { getMessagingToken } = await import('@/lib/whatsapp/token')
            const tok = getMessagingToken()
            const stickerId = message.sticker?.id
            if (stickerId && tok) {
              const { downloadMedia, compressImage, describeImage, storeChatImage, storeChatStickerFile } =
                await import('@/lib/whatsapp/media')
              const original = await downloadMedia(stickerId, tok)
              if (original) {
                const webp = await compressImage(original)
                if (await orgHasFeature(supabase, waAccount.org_id, 'stickers')) {
                  mediaType = 'sticker'
                  mediaPath = await storeChatStickerFile(supabase, waAccount.org_id, original)
                } else {
                  mediaPath = await storeChatImage(supabase, waAccount.org_id, webp)
                }
                const description = await describeImage(webp)
                if (description) content = `[Sticker: ${description}]`
              }
            }
          } catch (error) {
            log.warn('inbound sticker processing failed', { error, wamid: messageId })
          }
        } else if (type === 'location') {
          const loc = message.location
          const place = [loc?.name, loc?.address].filter(Boolean).join(', ')
          const coords =
            loc?.latitude !== undefined && loc?.longitude !== undefined ? `${loc.latitude}, ${loc.longitude}` : ''
          content = `[Ubicación: ${place || coords || 'sin detalle'}]`
          mediaNote = 'una ubicación'
        } else if (type === 'video') {
          const caption = message.video?.caption?.trim()
          content = caption ? `[Video] ${caption}` : '[Video]'
          mediaNote = 'un video'
        } else if (type === 'document') {
          const doc = message.document
          const caption = doc?.caption?.trim()
          // Salto de linea: el chat arma la tarjeta del archivo con
          // parseDocumentContent ("[Documento: x]\ntexto").
          content = `[Documento: ${doc?.filename ?? 'archivo'}]${caption ? `\n${caption}` : ''}`
          mediaNote = 'un documento'
          // Se guarda para abrirlo desde el chat (tipos en documentTypes.ts).
          try {
            const { getMessagingToken } = await import('@/lib/whatsapp/token')
            const tok = getMessagingToken()
            const { storeChatDocument } = await import('@/lib/whatsapp/media')
            if (doc?.id && tok) {
              mediaPath = await storeChatDocument(supabase, waAccount.org_id, doc, tok)
              if (mediaPath) mediaType = 'document'
            }
          } catch (error) {
            log.warn('inbound document processing failed', { error, wamid: messageId })
          }
        } else if (type === 'contacts') {
          content = sharedContactText(message.contacts)
          mediaNote = 'un contacto'
        } else if (type === 'order') {
          // El detalle se guarda para todas las agencias (Meta no lo vuelve a
          // mandar); en el texto y en el chat, solo con el flag.
          order = parseOrder(message.order)
          if (order) order = await nameOrder(supabase, waAccount.org_id, order, log)
          content =
            order && (await orgHasFeature(supabase, waAccount.org_id, 'catalogOrders'))
              ? detailedOrderContent(order)
              : orderContent(message.order)
          mediaNote = orderNote(content)
        } else if (type === 'reaction' && (await orgHasFeature(supabase, waAccount.org_id, 'reactions'))) {
          // Se guarda con el emoji para mostrarlo en el chat (CODE-193). Sigue
          // siendo marcador: no va al bot ni dispara "sin respuesta".
          content = reactionContent(message.reaction?.emoji)
        } else {
          // reaction, unsupported, etc.: placeholder en minuscula, no va al bot
          // (una reaccion con emoji no pide respuesta).
          content = noticeContent(message) ?? `[${type}]`
        }

        // Look up existing contact to decide whether to set name
        const { data: existing } = await supabase
          .from('contacts')
          .select('id, name')
          .eq('org_id', waAccount.org_id)
          .eq('phone', from)
          .maybeSingle()

        const nowIso = new Date().toISOString()
        const shouldSetName = profileName && (!existing || !existing.name)

        const { data: contact } = await supabase
          .from('contacts')
          .upsert(
            {
              org_id: waAccount.org_id,
              phone: from,
              last_seen_at: nowIso,
              ...(shouldSetName ? { name: profileName } : {}),
            },
            { onConflict: 'org_id,phone' }
          )
          .select('id, kind, kind_locked, custom_attributes')
          .single()

        if (!contact) continue

        // Agencia, proveedor o socio (flag businessContacts): el bot nunca le
        // responde, su chat espera a una persona y no crea lead. Un contacto
        // que ya chateaba con la agencia desde el celular se revisa la primera
        // vez que escribe (flag knownContacts): familia y proveedores tambien.
        const business =
          (await isBusinessContact(supabase, waAccount.org_id, contact.kind)) ||
          (await classifyKnownContact(supabase, waAccount.org_id, contact).catch((error) => {
            log.error('known contact classify failed', { error, contact_id: contact.id })
            return false
          }))

        // Una conversacion por contacto (CODE-162). Si esta resuelta y el
        // cliente vuelve a escribir, se REABRE la misma en vez de crear otra:
        // mantiene el historial en un hilo y las metricas no ven contactos
        // duplicados. Vuelve al bot, salvo que una persona la haya atendido
        // hace poco (flag stickyAgent): ahi sigue con esa persona.
        let { data: conversation } = await supabase
          .from('conversations')
          .select('id, bot_active, status, deleted_at')
          .eq('org_id', waAccount.org_id)
          .eq('contact_id', contact.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        const nowTs = new Date().toISOString()
        if (!conversation) {
          const { data: newConv } = await supabase
            .from('conversations')
            .insert({
              org_id: waAccount.org_id,
              contact_id: contact.id,
              status: business ? 'pending' : 'open',
              bot_active: !business,
              last_message_at: nowTs,
            })
            .select('id, bot_active, status, deleted_at')
            .single()

          conversation = newConv
        } else if (conversation.status === 'resolved' || conversation.deleted_at) {
          // Resuelta o eliminada (borrado logico): el cliente volvio, se
          // reabre la misma y vuelve a aparecer en el inbox. Si alguien del
          // equipo le escribio en las ultimas 24 h, sigue con esa persona (un
          // "gracias" o un 🙂 no tiene que contestarlo el bot sin contexto).
          const holder = conversation.deleted_at
            ? null
            : await recentAgent(supabase, conversation.id, waAccount.org_id).catch(() => null)
          const { data: reopened } = await supabase
            .from('conversations')
            .update(
              holder
                ? { status: 'open', bot_active: false, assigned_agent_id: holder, deleted_at: null, last_message_at: nowTs }
                : business
                  ? // Negocio: espera a una persona (dispara el aviso de traspaso).
                    { status: 'pending', bot_active: false, assigned_agent_id: null, deleted_at: null, last_message_at: nowTs }
                  : { status: 'open', bot_active: true, assigned_agent_id: null, deleted_at: null, last_message_at: nowTs }
            )
            .eq('id', conversation.id)
            .select('id, bot_active, status, deleted_at')
            .single()

          conversation = reopened ?? conversation
        } else {
          // open / pending: el estado no cambia. Una conversacion "esperando
          // agente" sigue esperando aunque el cliente insista (hasta 24 h: resumeBot).
          await supabase
            .from('conversations')
            .update({ last_message_at: nowTs })
            .eq('id', conversation.id)
          // Negocio con el bot prendido (se marco despues): apagarlo ya.
          if (business && conversation.bot_active) {
            const { data: paused } = await supabase
              .from('conversations')
              .update({ bot_active: false, status: 'pending', assigned_agent_id: null })
              .eq('id', conversation.id)
              .select('id, bot_active, status, deleted_at')
              .single()
            conversation = paused ?? conversation
          }
        }

        if (!conversation) continue

        // Insert message. El schema ya capea text.body, pero transcripciones
        // de audio y descripciones de imagen se generan después — capear igual.
        content = content.slice(0, 8192)
        const { error: insertError } = await supabase.from('messages').insert({
          conversation_id: conversation.id,
          role: 'user',
          content,
          from_bot: false,
          media_url: mediaPath,
          media_type: mediaType,
          wa_message_id: messageId ?? null,
        })

        // 23505 = unique violation en wa_message_id: ya hay una fila con este
        // wamid. Si es el aviso "[unsupported]", se llena con el mensaje de verdad
        // y sigue como uno nuevo (bot, lead). El filtro por content lo hace una
        // sola vez aunque Meta reintente.
        let filled = false
        if (insertError?.code === '23505' && messageId && type !== UNSUPPORTED_TYPE) {
          const { data: row, error: fillError } = await supabase
            .from('messages')
            .update({ content, media_url: mediaPath, media_type: mediaType })
            .eq('wa_message_id', messageId)
            .eq('content', UNSUPPORTED_CONTENT)
            .select('id')
            .maybeSingle()
          if (fillError) log.error('unsupported message fill failed', { error: fillError, wamid: messageId })
          filled = !!row
          if (filled) log.info('unsupported message replaced with real content', { wamid: messageId, type })
        }

        if (insertError && !filled) {
          // 23505 sin reemplazo: un reintento concurrente ya inserto este
          // mensaje — no llamar al bot de nuevo.
          if (insertError.code !== '23505') {
            // Mensaje del cliente perdido: no queda en el dashboard y el bot
            // no responde — el peor fallo silencioso posible.
            log.error('message insert failed', {
              error: insertError,
              conversation_id: conversation.id,
              wamid: messageId,
            })
            Sentry.captureException(new Error(`message insert failed: ${insertError.message}`), {
              tags: { route: 'webhooks/whatsapp', org_id: waAccount.org_id },
              extra: { code: insertError.code, conversation_id: conversation.id },
            })
          }
          continue
        }

        // Aparte del insert: si esto falla, el mensaje igual quedo guardado.
        if (order && messageId) {
          const { error: orderError } = await supabase.from('messages').update({ order_data: order }).eq('wa_message_id', messageId)
          if (orderError) log.error('order detail save failed', { error: orderError, wamid: messageId })
        }

        // Panel de leads: la tarjeta aparece con el primer mensaje. Con el bot
        // activo la ficha se llena al guardar su respuesta (save-bot-reply);
        // con un agente a cargo, se actualiza aca (con throttle).
        try {
          if (!business) {
            await ensureOpenLead(supabase, { id: conversation.id, org_id: waAccount.org_id, contact_id: contact.id })
            if (!conversation.bot_active) await refreshLead(supabase, conversation.id)
          }
        } catch (error) {
          log.warn('lead sync failed', { error, conversation_id: conversation.id })
        }

        // Call N8N bot if active and we have processable content.
        // Placeholders tipo [image]/[video]/[sticker] no van al bot — solo
        // texto real (incluye transcripciones de audio y descripciones de imagen).
        const placeholder = isPlaceholder(content)
        // En pausa y el equipo no lo atiende hace 24 h: vuelve al bot.
        let resumed: ResumedChat | null = null
        if (!conversation.bot_active && content && !placeholder && !business) {
          resumed = await resumeBot(supabase, waAccount.org_id, conversation.id, log)
          if (resumed) conversation = { ...conversation, bot_active: true, status: 'open' }
        }
        // Frenos de abuso (troll o bucle contra otro bot): en vez de seguir
        // respondiendo, la conversacion pasa a un agente. Nunca corta a un
        // cliente real: los limites estan muy por encima de una charla normal.
        let brake: AbuseReason | null = null
        if (conversation.bot_active && content && !placeholder) {
          brake = await detectAbuse(supabase, conversation.id).catch(() => null)
          if (brake) {
            await supabase
              .from('conversations')
              .update({ bot_active: false, status: 'pending', assigned_agent_id: null })
              .eq('id', conversation.id)
            log.warn('bot paused by abuse brake', { reason: brake, conversation_id: conversation.id })
            Sentry.captureMessage(`Abuse brake: ${brake}`, {
              level: 'warning',
              tags: { route: 'webhooks/whatsapp', org_id: waAccount.org_id, reason: brake },
              extra: { conversation_id: conversation.id },
            })
          }
        }

        // "Bot solo fuera de horario" (flag afterHoursOnly, Configuracion >
        // Horario). Dentro del horario el chat pasa al equipo como un traspaso
        // normal (bot_active false, pending, sin asignar): sale en "Por
        // responder", sin la etiqueta Bot, y el trigger registra el 'handoff'
        // que dispara el aviso. Fuera de horario, si ese chat sigue esperando y
        // nadie lo tomo, vuelve al bot. Se distingue de un traspaso que pidio el
        // bot porque el 'handoff' cayo dentro del horario (con la casilla
        // prendida el bot no contesta en horario, asi que no pudo pedirlo).
        let teamHours = false
        if (content && !placeholder && !brake && !business && (conversation.bot_active || conversation.status === 'pending')) {
          const { data: hoursOrg } = await supabase
            .from('organizations')
            .select('bot_config, is_beta, features')
            .eq('id', waAccount.org_id)
            .single()
          const cfg = hoursOrg?.bot_config as BotConfig | null
          if (cfg?.after_hours_only && hasFeature(hoursOrg as OrgFeatureFlags | null, 'afterHoursOnly')) {
            const tz = cfg.timezone || DEFAULT_TIMEZONE
            const openAt = (at?: Date) => {
              try {
                return isOpenNow(cfg.business_hours, tz, at)
              } catch {
                return isOpenNow(cfg.business_hours, DEFAULT_TIMEZONE, at)
              }
            }
            if (openAt()) {
              teamHours = true
              if (conversation.bot_active) {
                const { data: waiting } = await supabase
                  .from('conversations')
                  .update({ bot_active: false, status: 'pending', assigned_agent_id: null })
                  .eq('id', conversation.id)
                  .select('id, bot_active, status, deleted_at')
                  .single()
                conversation = waiting ?? conversation
              }
            } else if (!conversation.bot_active && conversation.status === 'pending') {
              const { data: lastHandoff } = await supabase
                .from('conversation_events')
                .select('created_at')
                .eq('conversation_id', conversation.id)
                .eq('type', 'handoff')
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle()
              if (lastHandoff && openAt(new Date(lastHandoff.created_at))) {
                const { data: back } = await supabase
                  .from('conversations')
                  .update({ bot_active: true, status: 'open' })
                  .eq('id', conversation.id)
                  .is('assigned_agent_id', null)
                  .select('id, bot_active, status, deleted_at')
                  .maybeSingle()
                conversation = back ?? conversation
              }
            }
          }
        }

        if (conversation.bot_active && content && !placeholder && !brake && !teamHours) {
          await askBot(
            supabase,
            {
              orgId: waAccount.org_id,
              conversationId: conversation.id,
              contactPhone: from,
              phoneNumberId: metadata.phone_number_id,
              contactName: existing?.name ?? profileName ?? null,
              content: resumed?.content ?? content,
              mediaNote: mediaNote ?? resumed?.mediaNote,
              chatNote: resumed?.chatNote,
            },
            log
          )
        }

        // Aca no se marca como leido: lo hace save-bot-reply cuando el bot ya
        // contesto (lib/whatsapp/readAfterReply.ts).
      }
    }
  }
}
