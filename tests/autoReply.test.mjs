// autoReplyRule: reconocer la bienvenida automatica de la app WhatsApp Business
// entre los mensajes que salen del celular. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { autoReplyCandidate, nearCustomerMessage, quietBefore } from '../lib/whatsapp/autoReplyRule.ts'

const ECHO = Date.parse('2026-12-10T23:31:57Z')
const s = (n) => n * 1000

test('textos cortos no son respuesta automatica', () => {
  assert.equal(autoReplyCandidate('Hola'), false)
  assert.equal(autoReplyCandidate('Ok está bien'), false)
  assert.equal(autoReplyCandidate('Gracias por comunicarte con Cocos Tours C.R.. Por favor, haznos saber cómo podemos ayudarte.'), true)
})

test('la bienvenida sale a los segundos del mensaje del cliente', () => {
  assert.equal(nearCustomerMessage(ECHO, [ECHO - s(2)]), true)
  assert.equal(nearCustomerMessage(ECHO, [ECHO - s(10)]), true)
})

test('el mensaje del cliente puede guardarse despues del eco (audio transcrito)', () => {
  // Cocos 10/12: eco 17:31:57, audio del cliente guardado 17:32:08
  assert.equal(nearCustomerMessage(ECHO, [ECHO + s(11)]), true)
  assert.equal(nearCustomerMessage(ECHO, [ECHO + s(30)]), true)
  assert.equal(nearCustomerMessage(ECHO, [ECHO + s(31)]), false)
})

test('un texto pegado a mano un minuto despues no es automatico', () => {
  assert.equal(nearCustomerMessage(ECHO, [ECHO - s(65)]), false)
  assert.equal(nearCustomerMessage(ECHO, []), false)
})

test('si el celular ya venia escribiendo en la charla, alguien la atiende', () => {
  assert.equal(quietBefore(ECHO, []), true)
  assert.equal(quietBefore(ECHO, [ECHO - s(90)]), false)
  assert.equal(quietBefore(ECHO, [ECHO - 2 * 60 * 60_000]), true)
})
