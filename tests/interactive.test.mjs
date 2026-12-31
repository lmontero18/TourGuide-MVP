// Mensajes interactivos (catalogo, botones, listas) que manda la agencia desde
// el celular. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldPaths, interactiveText } from '../lib/whatsapp/historyParse.ts'
import { groupInteractive } from '../lib/whatsapp/placeholders.ts'

const msg = (content, extra = {}) => ({ content, role: 'agent', createdAt: '18:30', delivery: 'sent', ...extra })

test('interactiveText usa el texto si viene; un producto sin texto da vacio', () => {
  assert.equal(interactiveText({ type: 'button', body: { text: '¿Qué tour te interesa?' } }), '¿Qué tour te interesa?')
  assert.equal(interactiveText({ type: 'product', action: { catalog_id: '1', product_retailer_id: 'x' } }), '')
  assert.equal(interactiveText(undefined), '')
})

test('el catalogo de Arenal (11 seguidos) queda en una burbuja con count 11', () => {
  const out = groupInteractive([msg('Te mando el catálogo'), ...Array.from({ length: 11 }, () => msg('[interactive]')), msg('Precios')])
  assert.deepEqual(out.map((m) => [m.content, m.count]), [['Te mando el catálogo', 1], ['[interactive]', 11], ['Precios', 1]])
})

test('no junta otros mensajes repetidos, ni otro minuto, lado o estado', () => {
  assert.equal(groupInteractive([msg('Hola'), msg('Hola')]).length, 2)
  assert.equal(groupInteractive([msg('[interactive]'), msg('[interactive]', { createdAt: '18:31' })]).length, 2)
  assert.equal(groupInteractive([msg('[interactive]'), msg('[interactive]', { role: 'user' })]).length, 2)
  assert.equal(groupInteractive([msg('[interactive]'), msg('[interactive]', { delivery: 'failed' })]).length, 2)
})

test('fieldPaths da los nombres de los campos y nunca los valores', () => {
  assert.deepEqual(fieldPaths({ type: 'product', action: { catalog_id: 'secreto' }, items: [{ id: 'secreto' }] }), ['type', 'action.catalog_id', 'items[].id'])
  assert.deepEqual(fieldPaths(undefined), [])
})
