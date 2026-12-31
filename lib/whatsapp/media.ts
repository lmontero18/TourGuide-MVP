// Descarga y procesamiento de media entrante de WhatsApp (Cloud API).
//
// Solo se persiste una version comprimida (webp <=1280px) en el bucket privado
// chat-media — el original nunca se guarda. La imagen pasa por vision UNA sola
// vez al recibirla: la descripcion queda como texto del mensaje y es lo que el
// bot usa en turnos siguientes (no se re-envia la imagen al LLM).

import 'server-only'

import sharp from 'sharp'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createLogger } from '@/lib/logger'

const log = createLogger({ module: 'whatsapp/media' })

// Overrideable para tests locales (mock de Graph API)
const GRAPH_API_BASE = process.env.META_GRAPH_API_BASE ?? 'https://graph.facebook.com/v21.0'
const MAX_DIMENSION = 1280
const WEBP_QUALITY = 75
// Si Graph API se cuelga no podemos bloquear el procesamiento del webhook.
const LOOKUP_TIMEOUT_MS = 10_000
const DOWNLOAD_TIMEOUT_MS = 20_000

// La descarga desde lookaside.fbsbx.com puede devolver error/HTML si la
// request no trae User-Agent (gotcha conocido de la Cloud API desde Node).
const MEDIA_HEADERS = (accessToken: string) => ({
  Authorization: `Bearer ${accessToken}`,
  'User-Agent': 'Tourfy/1.0 (+https://www.tourfy.app)',
})

// maxBytes: si Meta dice que el archivo es mas grande, no se descarga (un
// documento puede pesar 100 MB y el bucket corta en 16).
export async function downloadMedia(
  mediaId: string,
  accessToken: string,
  opts: { maxBytes?: number } = {}
): Promise<Buffer | null> {
  try {
    const metaRes = await fetch(`${GRAPH_API_BASE}/${mediaId}`, {
      headers: MEDIA_HEADERS(accessToken),
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
    })
    if (!metaRes.ok) {
      // Antes se devolvia null sin log: imposible saber por que fallaba.
      log.error('media lookup failed', {
        media_id: mediaId,
        status: metaRes.status,
        body: (await metaRes.text().catch(() => '')).slice(0, 300),
      })
      return null
    }

    const { url, file_size } = (await metaRes.json()) as { url?: string; file_size?: number }
    if (!url) {
      log.error('media lookup without url', { media_id: mediaId })
      return null
    }
    if (opts.maxBytes && Number(file_size) > opts.maxBytes) {
      log.info('media too large, not downloaded', { media_id: mediaId, file_size })
      return null
    }

    // La URL de descarga de Meta expira en ~5 minutos — descargar de inmediato.
    const fileRes = await fetch(url, {
      headers: MEDIA_HEADERS(accessToken),
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    })
    if (!fileRes.ok) {
      log.error('media download failed', {
        media_id: mediaId,
        status: fileRes.status,
        content_type: fileRes.headers.get('content-type'),
      })
      return null
    }

    return Buffer.from(await fileRes.arrayBuffer())
  } catch (error) {
    log.error('downloadMedia failed', { error, media_id: mediaId })
    return null
  }
}

export async function compressImage(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .rotate() // aplica orientacion EXIF antes de descartar metadata
    .resize(MAX_DIMENSION, MAX_DIMENSION, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer()
}

export async function describeImage(webp: Buffer): Promise<string | null> {
  if (!process.env.OPENAI_API_KEY) return null

  try {
    const { OpenAI } = await import('openai')
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    const res = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 100,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Describe en una frase corta (máx 40 palabras, en español) esta imagen que un cliente envió a una agencia de turismo por WhatsApp. Si contiene texto legible relevante (fechas, montos, nombres), inclúyelo. Copia los montos con su símbolo de moneda EXACTO como aparece (₡, C$, $, S/, etc.), sin convertirlo a dólares. Si es un comprobante o movimiento de pago, indica a quién se le pagó (comercio o destinatario).',
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/webp;base64,${webp.toString('base64')}`,
                detail: 'low',
              },
            },
          ],
        },
      ],
    })
    return res.choices[0]?.message?.content?.trim() || null
  } catch {
    return null
  }
}

// Sube la version comprimida al bucket chat-media y devuelve el path
// ({org_id}/{uuid}.webp) que se guarda en messages.media_url.
export async function storeChatImage(
  supabase: SupabaseClient,
  orgId: string,
  webp: Buffer
): Promise<string | null> {
  const path = `${orgId}/${crypto.randomUUID()}.webp`
  const { error } = await supabase.storage
    .from('chat-media')
    .upload(path, webp, { contentType: 'image/webp' })

  if (error) {
    log.error('chat-media upload failed', { error, org_id: orgId })
    return null
  }
  return path
}

// PDF que llega por WhatsApp (del cliente o del celular de la agencia): se
// guarda tal cual en chat-media para abrirlo desde el chat, como los que manda
// un agente (CODE-194). El bucket solo acepta PDF entre los documentos y corta
// en 16 MB: otro tipo o un PDF mas grande queda como "[Documento: x]".
const MAX_PDF_BYTES = 16 * 1024 * 1024

export function isPdf(mime: string | undefined, filename: string | undefined): boolean {
  return mime === 'application/pdf' || /\.pdf$/i.test(filename ?? '')
}

export async function storeChatPdf(
  supabase: SupabaseClient,
  orgId: string,
  mediaId: string,
  accessToken: string
): Promise<string | null> {
  const file = await downloadMedia(mediaId, accessToken, { maxBytes: MAX_PDF_BYTES })
  if (!file || file.length > MAX_PDF_BYTES) return null
  if (file.subarray(0, 5).toString('latin1') !== '%PDF-') {
    log.warn('document is not a pdf, not stored', { org_id: orgId, media_id: mediaId })
    return null
  }
  const path = `${orgId}/${crypto.randomUUID()}.pdf`
  const { error } = await supabase.storage
    .from('chat-media')
    .upload(path, file, { contentType: 'application/pdf' })
  if (error) {
    log.error('chat-media pdf upload failed', { error, org_id: orgId })
    return null
  }
  return path
}

// Foto o sticker: version comprimida en chat-media. Sin descripcion por IA
// (eso es para el bot, que solo lee lo que escribe el cliente).
export async function storeChatPhoto(
  supabase: SupabaseClient,
  orgId: string,
  mediaId: string,
  accessToken: string
): Promise<string | null> {
  const original = await downloadMedia(mediaId, accessToken)
  if (!original) return null
  return storeChatImage(supabase, orgId, await compressImage(original))
}

// Sticker (flag stickers): el archivo original, para no perder el movimiento. Si
// no es el WebP que manda WhatsApp, comprimido como una foto.
export async function storeChatStickerFile(
  supabase: SupabaseClient,
  orgId: string,
  original: Buffer
): Promise<string | null> {
  const { originalSticker } = await import('@/lib/whatsapp/stickerFile')
  return storeChatImage(supabase, orgId, (await originalSticker(original)) ?? (await compressImage(original)))
}

export async function storeChatSticker(
  supabase: SupabaseClient,
  orgId: string,
  mediaId: string,
  accessToken: string
): Promise<string | null> {
  const original = await downloadMedia(mediaId, accessToken)
  return original ? storeChatStickerFile(supabase, orgId, original) : null
}

// Audio (nota de voz o archivo): se guarda tal cual llega, sin convertir. Las
// notas de voz de WhatsApp son ogg/opus (~100-250 KB por minuto); Safari las
// reproduce desde la 17. AMR y otros tipos no se guardan (el navegador no los
// reproduce): el mensaje queda con su texto como antes.
const MAX_AUDIO_BYTES = 16 * 1024 * 1024
const AUDIO_EXT: Record<string, string> = { 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/aac': 'aac' }

// "audio/ogg; codecs=opus" -> "audio/ogg"; null si no lo guardamos.
export function storableAudioMime(mime: string | undefined): string | null {
  const base = (mime ?? '').split(';')[0].trim().toLowerCase()
  return AUDIO_EXT[base] ? base : null
}

export async function storeChatAudioFile(
  supabase: SupabaseClient,
  orgId: string,
  file: Buffer,
  mime: string | undefined
): Promise<string | null> {
  const type = storableAudioMime(mime)
  if (!type || file.length === 0 || file.length > MAX_AUDIO_BYTES) return null
  const path = `${orgId}/${crypto.randomUUID()}.${AUDIO_EXT[type]}`
  const { error } = await supabase.storage.from('chat-media').upload(path, file, { contentType: type })
  if (error) {
    log.error('chat-media audio upload failed', { error, org_id: orgId })
    return null
  }
  return path
}

export async function storeChatAudio(
  supabase: SupabaseClient,
  orgId: string,
  mediaId: string,
  mime: string | undefined,
  accessToken: string
): Promise<string | null> {
  if (!storableAudioMime(mime)) return null
  const file = await downloadMedia(mediaId, accessToken, { maxBytes: MAX_AUDIO_BYTES })
  return file ? storeChatAudioFile(supabase, orgId, file, mime) : null
}
