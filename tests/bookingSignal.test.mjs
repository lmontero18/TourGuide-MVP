import test from 'node:test'
import assert from 'node:assert/strict'
import { findBookingSignal, pendingBookingSignal } from '../lib/leads/bookingSignal.ts'

const chat = [
  { role: 'user', content: '¿Cómo pago?', created_at: '2027-01-01T10:00:00Z' },
  { role: 'assistant', content: 'Tu reserva está confirmada', created_at: '2027-01-01T10:01:00Z' },
  { role: 'user', content: 'Listo, ya hice el pago. ¡Gracias!', created_at: '2027-01-01T10:05:00Z' },
  { role: 'agent', content: 'Perfecto, los esperamos el martes', created_at: '2027-01-01T10:09:00Z' },
]

test('la señal lleva la fecha del mensaje que la prueba', () => {
  assert.deepEqual(findBookingSignal('said_paid', 'listo ya hice el pago', chat), { signal: 'said_paid', at: '2027-01-01T10:05:00Z' })
  assert.deepEqual(findBookingSignal('team_confirmed', 'Perfecto, los esperamos', chat), { signal: 'team_confirmed', at: '2027-01-01T10:09:00Z' })
})

test('sin un mensaje real que la pruebe no hay señal', () => {
  assert.equal(findBookingSignal('said_paid', 'ya transferí los 200', chat), null)
  assert.equal(findBookingSignal('said_paid', null, chat), null)
  assert.equal(findBookingSignal('otra', 'listo ya hice el pago', chat), null)
  assert.equal(findBookingSignal('said_paid', '...', chat), null)
})

test('solo cuenta si lo escribio quien corresponde: el bot no confirma ventas', () => {
  assert.equal(findBookingSignal('team_confirmed', 'Tu reserva está confirmada', chat), null)
  assert.equal(findBookingSignal('said_paid', 'Perfecto, los esperamos', chat), null)
})

test('"Todavía no" apaga la señal hasta que haya un mensaje nuevo', () => {
  const lead = (metadata, status = 'qualified') => ({ status, metadata })
  const signal = { booking_signal: 'receipt', booking_signal_at: '2027-01-01T10:05:00+00:00' }
  assert.equal(pendingBookingSignal(lead(signal)), 'receipt')
  assert.equal(pendingBookingSignal(lead({ ...signal, booking_dismissed_at: '2027-01-01T10:06:00.000Z' })), null)
  assert.equal(pendingBookingSignal(lead({ ...signal, booking_dismissed_at: '2027-01-01T10:04:00.000Z' })), 'receipt')
  assert.equal(pendingBookingSignal(lead(signal, 'converted')), null)
  assert.equal(pendingBookingSignal(lead(null)), null)
})
