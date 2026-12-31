// Stickers de WhatsApp: WebP de 512x512, hasta 100 KB si es fijo y 500 KB si
// tiene movimiento (limites de Meta; mas grande, el envio falla).
import 'server-only'

import sharp from 'sharp'

const SIZE = 512
const MAX_STATIC_BYTES = 100 * 1024
const MAX_ANIMATED_BYTES = 500 * 1024
const QUALITIES = [85, 70, 50, 30, 15]
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 }

// El archivo tal cual si ya cumple con lo que pide WhatsApp; null si no.
async function asIs(input: Buffer): Promise<Buffer | null> {
  const meta = await sharp(input, { animated: true }).metadata()
  const height = meta.pageHeight ?? meta.height
  const max = (meta.pages ?? 1) > 1 ? MAX_ANIMATED_BYTES : MAX_STATIC_BYTES
  return meta.format === 'webp' && meta.width === SIZE && height === SIZE && input.length <= max ? input : null
}

async function encode(input: Buffer, animated: boolean): Promise<Buffer | null> {
  for (const quality of QUALITIES) {
    const out = await sharp(input, { animated })
      .rotate() // orientacion EXIF de las fotos
      .resize(SIZE, SIZE, { fit: 'contain', background: TRANSPARENT })
      .webp({ quality })
      .toBuffer()
    if (out.length <= (animated ? MAX_ANIMATED_BYTES : MAX_STATIC_BYTES)) return out
  }
  return null
}

// Cualquier imagen (JPG, PNG, WebP) → sticker listo para mandar. Un animado que
// no entra ni con la calidad minima queda fijo. Tira si no es una imagen.
export async function toSticker(input: Buffer): Promise<Buffer> {
  const ready = await asIs(input)
  if (ready) return ready
  const { pages, format } = await sharp(input).metadata()
  const animated = format === 'webp' && (pages ?? 1) > 1 ? await encode(input, true) : null
  const out = animated ?? (await encode(input, false))
  if (!out) throw new Error('sticker does not fit the size limit')
  return out
}

// Sticker que llega por WhatsApp: se guarda sin convertir para no perder el
// movimiento. null si no es un WebP del tamaño que manda WhatsApp.
export async function originalSticker(input: Buffer): Promise<Buffer | null> {
  if (input.length > MAX_ANIMATED_BYTES) return null
  const meta = await sharp(input).metadata().catch(() => null)
  return meta?.format === 'webp' ? input : null
}
