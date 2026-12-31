// Lo que el cliente dejo sin respuesta cuando un chat vuelve al bot.
// Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { mediaNoteFor, pendingFromCustomer, teamChatNote, teamIsAttending, waitingSince } from '../lib/bot/pending.ts'

const NOW = Date.parse('2026-12-31T14:30:02Z')
const ago = (min) => new Date(NOW - min * 60_000).toISOString()
const msg = (role, content, min) => ({ role, content, created_at: ago(min) })

test('Arenal 31/12: queda pendiente lo que escribio el cliente despues del equipo', () => {
  const recent = [
    msg('user', 'Should I book here? Different date', 6),
    msg('agent', 'We are fully booked for today', 12),
    msg('user', 'Thanks', 57),
  ]
  assert.deepEqual(pendingFromCustomer(recent, NOW).map((m) => m.content), ['Should I book here? Different date'])
  assert.match(teamChatNote(recent), /Cliente: Thanks\nEquipo: We are fully booked for today$/)
})

test('varios mensajes van del mas viejo al mas nuevo', () => {
  const recent = [msg('user', 'dos', 1), msg('user', 'uno', 2), msg('assistant', 'hola', 3)]
  assert.deepEqual(pendingFromCustomer(recent, NOW).map((m) => m.content), ['uno', 'dos'])
  assert.equal(teamChatNote(recent), '')
})

test('nada pendiente: contesto el equipo, el equipo mando una foto, sin mensajes o fuera de la ventana de WhatsApp', () => {
  assert.equal(pendingFromCustomer([msg('agent', 'listo', 1), msg('user', 'hola', 2)], NOW).length, 0)
  assert.equal(pendingFromCustomer([msg('agent', '[image]', 1), msg('user', 'foto?', 2)], NOW).length, 0)
  assert.equal(pendingFromCustomer([], NOW).length, 0)
  assert.equal(pendingFromCustomer([msg('user', 'hola', 23 * 60 + 1)], NOW).length, 0)
})

test('la foto de un comprobante sigue contando como imagen', () => {
  const pending = [msg('user', 'Perfect thanks [Imagen: Comprobante de pago]', 2), msg('user', 'I already did the payment', 1)]
  assert.equal(mediaNoteFor(pending), 'una imagen')
  assert.equal(mediaNoteFor([msg('user', 'hola', 1)]), null)
})

test('la espera cuenta desde que el chat volvio al bot', () => {
  const back = { type: 'returned_to_bot', created_at: ago(0) }
  assert.equal(waitingSince(ago(6), back), NOW)
  assert.equal(waitingSince(ago(6), null), Date.parse(ago(6)))
  // El cliente escribio despues de que volvio: cuenta desde el mensaje.
  assert.equal(waitingSince(ago(6), { type: 'returned_to_bot', created_at: ago(9) }), Date.parse(ago(6)))
})

test('reabrir a mano un chat resuelto no lo pausa por un mensaje viejo', () => {
  assert.equal(waitingSince(ago(20), { type: 'reopened', created_at: ago(1) }), null)
  assert.equal(waitingSince(ago(1), { type: 'reopened', created_at: ago(2) }), Date.parse(ago(1)))
})

test('24 h sin el equipo: el chat en pausa vuelve al bot', () => {
  assert.equal(teamIsAttending([ago(41 * 60), null], NOW), false)
  assert.equal(teamIsAttending([null, undefined], NOW), false)
  assert.equal(teamIsAttending([ago(41 * 60), ago(23 * 60)], NOW), true)
  assert.equal(teamIsAttending([ago(5), ago(41 * 60)], NOW), true)
})
