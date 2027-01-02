// Ficha de Clientes: datos que salen de todos sus viajes. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { bookedTotals, isReturning } from '../lib/customers.ts'
import { firstText } from '../lib/leads/emptyValue.ts'

test('correo: el primero que tenga algo, sin los "null" de la IA', () => {
  assert.equal(firstText(['null', undefined, ' ana@example.com ', 'viejo@example.com']), 'ana@example.com')
  assert.equal(firstText([null, 'N/A']), null)
  assert.equal(firstText([]), null)
})

test('total vendido: solo reservas con monto, separado por moneda', () => {
  assert.deepEqual(
    bookedTotals([
      { status: 'converted', amount: 210, currency: 'USD' },
      { status: 'converted', amount: 260, currency: null },
      { status: 'converted', amount: 50000, currency: 'CRC' },
      { status: 'converted', amount: null, currency: 'USD' },
      { status: 'qualified', amount: 380, currency: 'USD' },
    ]),
    [['USD', 470], ['CRC', 50000]],
  )
})

test('recurrente: mas de una oportunidad', () => {
  assert.equal(isReturning({ trips: 1 }), false)
  assert.equal(isReturning({ trips: 2 }), true)
})
