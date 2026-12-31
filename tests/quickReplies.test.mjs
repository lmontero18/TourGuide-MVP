// Respuestas rapidas del chat. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { findGap, searchQuickReplies, slashQuery } from '../lib/quickReplies.ts'

const replies = [
  { id: '1', name: 'Confirmar recogida', body: 'Hora: XXXX. Tour BIG AMA' },
  { id: '2', name: 'Diferencia AMA y BIG AMA', body: 'La diferencia es…' },
  { id: '3', name: 'Cancelación', body: 'Con 24 horas de anticipación.' },
]

test('"/" abre la lista al principio o despues de un espacio', () => {
  assert.deepEqual(slashQuery('/'), { start: 0, query: '' })
  assert.deepEqual(slashQuery('/big ama'), { start: 0, query: 'big ama' })
  assert.deepEqual(slashQuery('Claro. /peso'), { start: 7, query: 'peso' })
  assert.deepEqual(slashQuery('Hola\n/peso'), { start: 5, query: 'peso' })
})

test('una barra dentro del texto no abre la lista', () => {
  for (const v of ['', 'Hola', '24/7', 'y/o', '8 / 10', 'a las 8 / ', 'https://tourfy.app/x', '/peso\notra linea']) {
    assert.equal(slashQuery(v), null, v)
  }
})

test('busca en nombre y texto, sin tildes, primero por nombre', () => {
  assert.deepEqual(searchQuickReplies(replies, 'big ama').map((r) => r.id), ['2', '1'])
  assert.deepEqual(searchQuickReplies(replies, 'CANCELACION').map((r) => r.id), ['3'])
  assert.equal(searchQuickReplies(replies, 'zzz').length, 0)
  assert.equal(searchQuickReplies(replies, '').length, 3)
})

test('encuentra el dato por llenar', () => {
  assert.deepEqual(findGap('Hora: XXXX (am)'), { start: 6, end: 10 })
  assert.deepEqual(findGap('mañana xxxxxx!!'), { start: 7, end: 13 })
  for (const v of ['talla XXL', 'XXXX1234', 'éxxxxito', 'Hora: 8:00']) assert.equal(findGap(v), null, v)
})
