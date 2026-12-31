// Numero de no leidos del menu: clientes y negocios por separado. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { countUnread } from '../lib/unread.ts'

const list = [
  { contactKind: 'customer', status: 'open', unreadCount: 3 },
  { contactKind: 'customer', status: 'resolved', unreadCount: 1 },
  { contactKind: 'business', status: 'pending', unreadCount: 2 },
  { contactKind: 'business', status: 'open', unreadCount: 0 },
]

test('negocios cuenta aparte y no infla el numero de clientes', () => {
  assert.deepEqual(countUnread(list, true), { customers: 1, business: 1 })
})

test('sin el flag no hay bandeja de negocios: todo es de clientes', () => {
  assert.deepEqual(countUnread(list, false), { customers: 2, business: 0 })
})

test('una resuelta marcada a mano como no leida si cuenta', () => {
  const marked = [{ contactKind: 'customer', status: 'resolved', unreadCount: 1, markedUnread: true }]
  assert.deepEqual(countUnread(marked, true), { customers: 1, business: 0 })
})
