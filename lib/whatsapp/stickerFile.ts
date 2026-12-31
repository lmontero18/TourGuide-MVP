// Stickers de WhatsApp: WebP de 512x512, hasta 100 KB si es fijo y 500 KB si
// tiene movimiento (limites de Meta; mas grande, el envio falla).
import 'server-only'

import sharp from 'sharp'

const SIZE = 512
const MAX_STATIC_BYTES = 100 * 1024
const MAX_ANIMATED_BYTES = 500 * 1024
const MAX_RECEIVED_BYTES = 5 * 1024 * 1024
const QUALITIES = [85, 70, 50, 30, 15]
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 }

// El archivo tal cual si ya cumple con lo que pide WhatsApp; null si no.
async function asIs(input: Buffer): Promise<Buffer | null> {
  const meta = await sharp(input, { animated: true }).metadata()
  const height = meta.pageHeight ?? meta.height
  const max = (meta.pages ?? 1) > 1 ? MAX_ANIMATED_BYTES : MAX_STATIC_BYTES
  return meta.format === 'webp' && meta.width === SIZE && height === SIZE && input.length <= max ? input : null
}

async function encode(input: Buffer): Promise<Buffer | null> {
  for (const quality of QUALITIES) {
    const out = await sharp(input)
      .rotate() // orientacion EXIF de las fotos
      .resize(SIZE, SIZE, { fit: 'contain', background: TRANSPARENT })
      .webp({ quality })
      .toBuffer()
    if (out.length <= MAX_STATIC_BYTES) return out
  }
  return null
}

// Animado que pesa mas de lo que WhatsApp deja mandar (los que se hacen de un
// video llegan de ~1 MB): baja la calidad y, si no alcanza, tambien los cuadros
// por segundo. Dura lo mismo. null si ni asi entra. Cada intento codifica todos
// los cuadros (lo lento), asi que se arranca por el que deberia entrar segun lo
// que pesa el original, no por la mejor calidad.
const ANIMATED_STEPS = [
  { keep: 1, quality: 45 },
  { keep: 1, quality: 25 },
  { keep: 2, quality: 30 },
  { keep: 3, quality: 20 },
  { keep: 4, quality: 10 },
]
const LIGHT_INPUT_BYTES = 800 * 1024

async function encodeAnimated(input: Buffer): Promise<Buffer | null> {
  const { data, info } = await sharp(input, { animated: true })
    .resize(SIZE, SIZE, { fit: 'contain', background: TRANSPARENT })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { delay = [], loop = 0 } = await sharp(input, { animated: true }).metadata()
  const frameBytes = SIZE * SIZE * info.channels
  const frames = data.length / frameBytes
  for (const { keep, quality } of ANIMATED_STEPS.slice(input.length > LIGHT_INPUT_BYTES ? 1 : 0)) {
    const kept: Buffer[] = []
    const delays: number[] = []
    for (let i = 0; i < frames; i++) {
      const ms = delay[i] || 100
      if (i % keep === 0) {
        kept.push(data.subarray(i * frameBytes, (i + 1) * frameBytes))
        delays.push(ms)
      } else {
        delays[delays.length - 1] += ms
      }
    }
    if (kept.length < 2) return null
    const out = await sharp(Buffer.concat(kept), {
      raw: { width: SIZE, height: SIZE * kept.length, channels: info.channels as 4, pageHeight: SIZE },
    })
      .webp({ quality, delay: delays, loop, effort: 1 })
      .toBuffer()
    if (out.length <= MAX_ANIMATED_BYTES) return out
  }
  return null
}

// Cualquier imagen (JPG, PNG, WebP, GIF) → sticker listo para mandar. Un animado que
// no entra ni con la calidad minima queda fijo. Tira si no es una imagen.
export async function toSticker(input: Buffer): Promise<Buffer> {
  const ready = await asIs(input)
  if (ready) return ready
  const { pages, format } = await sharp(input).metadata()
  const animated = (format === 'webp' || format === 'gif') && (pages ?? 1) > 1 ? await encodeAnimated(input) : null
  const out = animated ?? (await encode(input))
  if (!out) throw new Error('sticker does not fit the size limit')
  return out
}

// Sticker que llega por WhatsApp: se guarda sin convertir para no perder el
// movimiento. El limite de 500 KB es solo para mandar: los que llegan pueden
// pesar mas, y convertirlos los dejaba quietos. null si no es un WebP.
export async function originalSticker(input: Buffer): Promise<Buffer | null> {
  if (input.length > MAX_RECEIVED_BYTES) return null
  const meta = await sharp(input).metadata().catch(() => null)
  return meta?.format === 'webp' ? input : null
}
