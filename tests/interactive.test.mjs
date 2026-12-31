// Mensajes interactivos (catalogo, botones, listas) que manda la agencia desde
// el celular. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldPaths, interactiveText } from '../lib/whatsapp/historyParse.ts'
import { groupNotices, isPlaceholder, noticeContent, noticeText, orderContent, parseNotice } from '../lib/whatsapp/placeholders.ts'

const msg = (content, extra = {}) => ({ content, role: 'agent', createdAt: '18:30', delivery: 'sent', ...extra })

test('interactiveText usa el texto si viene; un producto sin texto da vacio', () => {
  assert.equal(interactiveText({ type: 'button', body: { text: '¿Qué tour te interesa?' } }), '¿Qué tour te interesa?')
  assert.equal(interactiveText({ type: 'product', action: { catalog_id: '1', product_retailer_id: 'x' } }), '')
  assert.equal(interactiveText(undefined), '')
})

test('el catalogo de Arenal (11 seguidos) queda en una burbuja con count 11', () => {
  const out = groupNotices([msg('Te mando el catálogo'), ...Array.from({ length: 11 }, () => msg('[interactive]')), msg('Precios')])
  assert.deepEqual(out.map((m) => [m.content, m.count]), [['Te mando el catálogo', 1], ['[interactive]', 11], ['Precios', 1]])
})

test('no junta otros mensajes repetidos, ni otro minuto, lado o estado', () => {
  assert.equal(groupNotices([msg('Hola'), msg('Hola')]).length, 2)
  assert.equal(groupNotices([msg('[interactive]'), msg('[interactive]', { createdAt: '18:31' })]).length, 2)
  assert.equal(groupNotices([msg('[interactive]'), msg('[interactive]', { role: 'user' })]).length, 2)
  assert.equal(groupNotices([msg('[interactive]'), msg('[interactive]', { delivery: 'failed' })]).length, 2)
})

test('fieldPaths da los nombres de los campos y nunca los valores', () => {
  assert.deepEqual(fieldPaths({ type: 'product', action: { catalog_id: 'secreto' }, items: [{ id: 'secreto' }] }), ['type', 'action.catalog_id', 'items[].id'])
  assert.deepEqual(fieldPaths(undefined), [])
})

const label = (kind, count) => `${kind}×${count}`

test('archivo del historial que Meta no mando', () => {
  assert.equal(noticeText('[Archivo]', label), 'file×1')
})

test('ningun marcador en minuscula se ve crudo; el texto normal y las reacciones no cambian', () => {
  for (const kind of ['interactive', 'edit', 'revoke', 'unsupported', 'system', 'image', 'audio']) {
    assert.equal(noticeText(`[${kind}]`, label), `${kind}×1`)
  }
  assert.equal(noticeText('[poll_creation]', label), 'other×1')
  assert.equal(noticeText('[product] SKU-1', label, 11), 'product×11')
  assert.equal(noticeText('[edit] A las 9 am', label), 'edit×1: A las 9 am')
  for (const plain of ['Hola', '[reaction]', '[reaction] 👍', '[Pedido]', '[Imagen: volcán]', '[Contacto: Ana]']) assert.equal(parseNotice(plain), null)
})

test('productos con codigos distintos se juntan; un producto y un interactivo no', () => {
  const out = groupNotices([msg('[product] a'), msg('[product] b'), msg('[interactive]')])
  assert.deepEqual(out.map((m) => m.count), [2, 1])
})

test('noticeContent: editado, eliminado y aviso del sistema', () => {
  assert.equal(noticeContent({ type: 'edit', edit: { original_message_id: 'x', message: { type: 'text', text: { body: 'A las 9' } } } }), '[edit] A las 9')
  assert.equal(noticeContent({ type: 'edit', edit: { message: { type: 'image', image: { caption: 'Nuevo' } } } }), '[edit] Nuevo')
  assert.equal(noticeContent({ type: 'edit' }), '[edit]')
  assert.equal(noticeContent({ type: 'revoke', revoke: { original_message_id: 'x' } }), '[revoke]')
  assert.equal(noticeContent({ type: 'system', system: { body: 'Cambió de número' } }), '[system] Cambió de número')
  assert.equal(noticeContent({ type: 'text' }), null)
})

test('orderContent: cantidad y nota; el pedido va al bot y los avisos no', () => {
  assert.equal(orderContent({ product_items: [{ product_retailer_id: 'a', quantity: 2 }, { quantity: 1 }], text: 'Para el sábado' }), '[Pedido: 3 productos del catálogo]\nPara el sábado')
  assert.equal(orderContent({ product_items: [{ quantity: 1 }] }), '[Pedido: 1 producto del catálogo]')
  assert.equal(orderContent(undefined), '[Pedido]')
  assert.equal(isPlaceholder('[Pedido]'), false)
  for (const c of ['[edit] A las 9', '[revoke]', '[system] x', '[product] a']) assert.equal(isPlaceholder(c), true)
})
