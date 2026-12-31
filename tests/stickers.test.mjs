// Stickers en el chat y la bandeja. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { noticeText, parseSticker } from '../lib/whatsapp/placeholders.ts'

test('parseSticker reconoce el sticker con y sin descripcion', () => {
  assert.deepEqual(parseSticker('[Sticker]'), { description: null })
  assert.deepEqual(parseSticker('[Sticker: un gato [feliz]\nque dice "ok"]'), { description: 'un gato [feliz]\nque dice "ok"' })
  assert.equal(parseSticker('[Imagen: un sticker]'), null)
  assert.equal(parseSticker('Mira este [Sticker]'), null)
})

test('la bandeja muestra el sticker con palabras, sin corchetes', () => {
  const label = (kind) => (kind === 'sticker' ? 'Sticker' : kind)
  assert.equal(noticeText('[Sticker]', label), 'Sticker')
  assert.equal(noticeText('[Sticker: pulgar arriba]', label), 'Sticker: pulgar arriba')
})
