// Aviso 'unsupported' de Meta seguido del mensaje de verdad con el mismo wamid.
// Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { replacesUnsupported, unsupportedReason } from '../lib/whatsapp/placeholders.ts'

test('el mensaje de verdad reemplaza al aviso "[unsupported]"', () => {
  assert.equal(replacesUnsupported('[unsupported]', 'text'), true)
  assert.equal(replacesUnsupported('[unsupported]', 'audio'), true)
})

test('un reintento de Meta no reemplaza nada', () => {
  assert.equal(replacesUnsupported('[unsupported]', 'unsupported'), false)
  assert.equal(replacesUnsupported('Hola', 'text'), false)
  // El de verdad llego primero: el aviso tardio no lo pisa.
  assert.equal(replacesUnsupported('Hola', 'unsupported'), false)
})

test('codigo y tipo para los logs', () => {
  assert.deepEqual(unsupportedReason({ type: 'unsupported', errors: [{ code: 131060 }] }), { code: 131060, kind: null })
  assert.deepEqual(
    unsupportedReason({ type: 'unsupported', errors: [{ code: 131051 }], unsupported: { type: 'poll_creation' } }),
    { code: 131051, kind: 'poll_creation' }
  )
  assert.deepEqual(unsupportedReason({ type: 'unsupported' }), { code: null, kind: null })
})
