// Que chat esta abierto segun la ruta. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { activeConversationId, inboxHref } from '../lib/conversations/path.ts'

const ID = 'd0000000-0000-4000-8000-0000000000c1'

test('el chat abierto se reconoce en clientes y en negocios', () => {
  assert.equal(activeConversationId(`/conversations/${ID}`), ID)
  assert.equal(activeConversationId(`/conversations/business/${ID}`), ID)
})

test('en las listas no hay chat abierto', () => {
  for (const path of ['/conversations', '/conversations/', '/conversations/business', '/conversations/business/', '/metrics']) {
    assert.equal(activeConversationId(path), null, path)
  }
})

test('se vuelve a la bandeja de donde se vino', () => {
  assert.equal(inboxHref(`/conversations/business/${ID}`), '/conversations/business')
  assert.equal(inboxHref(`/conversations/${ID}`), '/conversations')
})
