// Stickers de la agencia (flag `stickers`): bucket privado y limites. Pure: lo
// usan el selector del chat y las API routes.
export const STICKERS_BUCKET = 'stickers'
export const STICKER_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
// Vercel corta el body en 4.5 MB. Lo que se guarda pesa como mucho 500 KB.
export const STICKER_UPLOAD_MAX_BYTES = 4 * 1024 * 1024
// Por agencia: el selector los carga todos juntos.
export const MAX_STICKERS = 60

export interface Sticker {
  id: string
  path: string
}
