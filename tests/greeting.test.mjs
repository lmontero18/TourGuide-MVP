// greetingMoment: primera vez / vuelve despues de 30+ dias. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { greetingMoment, greetingNote } from '../lib/bot/greeting.ts'

const now = Date.parse('2026-12-04T15:00:00Z')
const ago = (min) => new Date(now - min * 60_000).toISOString()
const DAY = 24 * 60

test('primer mensaje de un cliente nuevo', () => {
  assert.deepEqual(greetingMoment([{ role: 'user', created_at: ago(0) }], now), { kind: 'first' })
})

test('rafaga del cliente nuevo antes de que conteste el bot: sigue siendo la primera vez', () => {
  const recent = [{ role: 'user', created_at: ago(0) }, { role: 'user', created_at: ago(1) }]
  assert.deepEqual(greetingMoment(recent, now), { kind: 'first' })
})

test('ya le contesto el bot en esta charla: no saluda de nuevo', () => {
  const recent = [{ role: 'user', created_at: ago(0) }, { role: 'assistant', created_at: ago(2) }, { role: 'user', created_at: ago(3) }]
  assert.equal(greetingMoment(recent, now), null)
})

test('vuelve despues de 3 meses', () => {
  const recent = [{ role: 'user', created_at: ago(0) }, { role: 'assistant', created_at: ago(90 * DAY) }, { role: 'user', created_at: ago(90 * DAY + 1) }]
  assert.deepEqual(greetingMoment(recent, now), { kind: 'returning', days: 90 })
})

test('escribio hace una semana: no es "vuelve"', () => {
  const recent = [{ role: 'user', created_at: ago(0) }, { role: 'assistant', created_at: ago(7 * DAY) }]
  assert.equal(greetingMoment(recent, now), null)
})

test('vuelve y ya se le dio la bienvenida en esta charla: no repite', () => {
  const recent = [{ role: 'user', created_at: ago(0) }, { role: 'assistant', created_at: ago(1) }, { role: 'user', created_at: ago(2) }, { role: 'assistant', created_at: ago(60 * DAY) }]
  assert.equal(greetingMoment(recent, now), null)
})

test('notas: saludo solo si hay texto; bienvenida solo si esta prendida', () => {
  assert.equal(greetingNote({ moment: { kind: 'first' }, greeting: '' }), '')
  assert.match(greetingNote({ moment: { kind: 'first' }, greeting: '¡Hola! Bienvenido' }), /SALUDO INICIAL.*¡Hola! Bienvenido/s)
  assert.equal(greetingNote({ moment: { kind: 'returning', days: 40 }, welcomeBack: false }), '')
  assert.match(greetingNote({ moment: { kind: 'returning', days: 90 }, welcomeBack: true, contactName: 'Ana' }), /vuelve despues de unos 3 meses.*"Ana"/s)
})
