// handoffTimeNote: abierto/cerrado y cuando abre. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { describeBusinessHours, expandDays, handoffTimeNote, isOpenNow, weeklyFromDays } from '../lib/bot/businessHours.ts'

const TZ = 'America/Costa_Rica' // UTC-6, sin horario de verano
const weekdaysOnly = { weekdays: { start: '09:00', end: '18:00' }, weekend: null }
const everyDay = { weekdays: { start: '07:00', end: '21:00' }, weekend: { start: '07:00', end: '21:00' } }
// 2026-11-14 es sabado; 2026-11-17 es martes.
const at = (isoLocal) => new Date(`${isoLocal}-06:00`)

test('abierto dentro del horario', () => {
  assert.match(handoffTimeNote(weekdaysOnly, TZ, at('2026-11-17T11:20:00')), /ABIERTA.*en breve/)
  assert.match(handoffTimeNote(everyDay, TZ, at('2026-11-14T14:03:00')), /ABIERTA/)
})

test('sabado con el finde cerrado: abre el lunes', () => {
  const note = handoffTimeNote(weekdaysOnly, TZ, at('2026-11-14T14:03:00'))
  assert.match(note, /CERRADA y abre el lunes a las 9:00/)
  assert.match(note, /NO digas "en breve"/)
})

test('de noche: abre mañana', () => {
  assert.match(handoffTimeNote(weekdaysOnly, TZ, at('2026-11-17T20:15:00')), /abre mañana a las 9:00/)
  assert.match(handoffTimeNote(everyDay, TZ, at('2026-11-14T22:00:00')), /abre mañana a las 7:00/)
})

test('de madrugada: abre hoy', () => {
  assert.match(handoffTimeNote(weekdaysOnly, TZ, at('2026-11-17T06:30:00')), /abre hoy a las 9:00/)
})

test('viernes de noche con el finde cerrado: abre el lunes', () => {
  assert.match(handoffTimeNote(weekdaysOnly, TZ, at('2026-11-20T19:00:00')), /abre el lunes/)
})

test('la hora de cierre ya cuenta como cerrado', () => {
  assert.match(handoffTimeNote(weekdaysOnly, TZ, at('2026-11-17T18:00:00')), /CERRADA/)
})

test('formato viejo (un solo rango) vale para todos los dias', () => {
  assert.match(handoffTimeNote({ start: '08:00', end: '17:00' }, TZ, at('2026-11-14T10:00:00')), /ABIERTA/)
})

test('timezone invalida tira error (el webhook cae al default)', () => {
  assert.throws(() => handoffTimeNote(weekdaysOnly, 'Not/AZone', new Date()))
})

test('isOpenNow: horario de Efrain (6:30 a 22:00 todos los dias)', () => {
  const efrain = { weekdays: { start: '06:30', end: '22:00' }, weekend: { start: '06:30', end: '22:00' } }
  assert.equal(isOpenNow(efrain, TZ, at('2026-11-17T06:29:00')), false)
  assert.equal(isOpenNow(efrain, TZ, at('2026-11-17T06:30:00')), true)
  assert.equal(isOpenNow(efrain, TZ, at('2026-11-14T21:59:00')), true)
  assert.equal(isOpenNow(efrain, TZ, at('2026-11-14T22:00:00')), false)
  assert.equal(isOpenNow(weekdaysOnly, TZ, at('2026-11-14T11:00:00')), false)
})

// Horario por cada dia (flag hoursByDay): sabado medio dia, domingo cerrado.

const R = (start, end) => ({ start, end })
const byDay = weeklyFromDays([null, R('08:00', '17:00'), R('08:00', '17:00'), R('08:00', '17:00'), R('08:00', '17:00'), R('08:00', '17:00'), R('08:00', '12:00')])

test('days: guarda weekdays/weekend de compatibilidad', () => {
  assert.deepEqual(byDay.weekdays, R('08:00', '17:00'))
  assert.deepEqual(byDay.weekend, R('08:00', '12:00'))
})

test('days: abierto el sabado a la mañana, cerrado el domingo', () => {
  // 2026-12-05 es sabado; 10:00 en Costa Rica = 16:00 UTC
  assert.equal(isOpenNow(byDay, 'America/Costa_Rica', new Date('2026-12-05T16:00:00Z')), true)
  assert.equal(isOpenNow(byDay, 'America/Costa_Rica', new Date('2026-12-05T19:00:00Z')), false)
  assert.equal(isOpenNow(byDay, 'America/Costa_Rica', new Date('2026-12-06T16:00:00Z')), false)
})

test('days: sabado a la tarde dice que abren el lunes', () => {
  assert.match(handoffTimeNote(byDay, 'America/Costa_Rica', new Date('2026-12-05T20:00:00Z')), /el lunes a las 8:00/)
})

test('days: texto del horario para el bot', () => {
  assert.equal(describeBusinessHours(byDay), 'Lunes a viernes: 08:00 a 17:00. Sabado: 08:00 a 12:00. Domingo: cerrado.')
})

test('formato de antes: expandDays da sabado y domingo iguales', () => {
  const d = expandDays({ weekdays: R('09:00', '18:00'), weekend: null })
  assert.equal(d[0], null)
  assert.equal(d[6], null)
  assert.deepEqual(d[3], R('09:00', '18:00'))
})
