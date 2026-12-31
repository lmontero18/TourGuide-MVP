// Reacciones a un mensaje (flag messageReactions).
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { QUICK_REACTIONS, isEmoji, isReactable, reactionBadge } from '../lib/reactions.ts'

test('todos los emojis del selector pasan el chequeo del servidor', () => {
  const all = createRequire(import.meta.url)('emojibase-data/es/compact.json').filter((e) => e.group !== undefined && e.group !== 2)
  assert.ok(all.length > 1800)
  assert.deepEqual(all.filter((e) => !isEmoji(e.unicode)).map((e) => e.unicode), [])
  assert.ok(QUICK_REACTIONS.every(isEmoji))
  assert.ok(isEmoji('👍🏽'))
})

test('texto, vacio o varios emojis no pasan', () => {
  for (const v of ['', 'ok', '1', '👍👍', '👍 ok', '[reaction]']) assert.equal(isEmoji(v), false, v)
})

test('solo mensajes que WhatsApp conoce, entregables y de menos de 30 dias', () => {
  const now = Date.parse('2026-12-31T12:00:00Z')
  const msg = { wa_message_id: 'wamid.x', created_at: '2026-12-30T12:00:00Z', delivery_status: null }
  assert.equal(isReactable(msg, now), true)
  assert.equal(isReactable({ ...msg, wa_message_id: null }, now), false)
  assert.equal(isReactable({ ...msg, delivery_status: 'failed' }, now), false)
  assert.equal(isReactable({ ...msg, created_at: '2026-11-30T12:00:00Z' }, now), false)
})

test('la pastilla junta el mismo emoji de los dos lados', () => {
  assert.deepEqual(reactionBadge('❤️', '❤️'), { emojis: ['❤️'], count: 2 })
  assert.deepEqual(reactionBadge('❤️', '👍'), { emojis: ['❤️', '👍'], count: 2 })
  assert.deepEqual(reactionBadge(null, null), { emojis: [], count: 0 })
})
