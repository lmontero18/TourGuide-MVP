import test from 'node:test'
import assert from 'node:assert/strict'
import { detailedOrderContent, orderCodes, orderTotal, parseOrder, withNames } from '../lib/whatsapp/order.ts'
import { orderNote } from '../lib/bot/pending.ts'
import { isPlaceholder, parseNotice } from '../lib/whatsapp/placeholders.ts'

const raw = {
  catalog_id: '1',
  text: ' Para el sábado ',
  product_items: [
    { product_retailer_id: 'zip12', quantity: 2, item_price: 100.57, currency: 'USD' },
    { product_retailer_id: 'night', quantity: '1', item_price: '75.71', currency: 'USD' },
  ],
}

test('parseOrder guarda codigo, cantidad y precio; sin productos es null', () => {
  const order = parseOrder(raw)
  assert.deepEqual(order.items[0], { code: 'zip12', qty: 2, price: 100.57, currency: 'USD', name: null })
  assert.deepEqual(orderCodes(order), ['zip12', 'night'])
  assert.deepEqual(orderTotal(order), { amount: 276.85, currency: 'USD' })
  for (const bad of [undefined, null, {}, { product_items: [] }, { product_items: 'x' }]) assert.equal(parseOrder(bad), null)
  assert.deepEqual(parseOrder({ product_items: [null] }).items[0], { code: null, qty: 1, price: null, currency: null, name: null })
})

test('sin precio o con dos monedas no hay total', () => {
  const item = (over) => ({ product_retailer_id: 'a', quantity: 1, item_price: 5, currency: 'USD', ...over })
  assert.equal(orderTotal(parseOrder({ product_items: [item(), item({ item_price: undefined })] })), null)
  assert.equal(orderTotal(parseOrder({ product_items: [item(), item({ currency: 'CRC' })] })), null)
})

test('el texto lleva los nombres que se conocen y va al bot', () => {
  const content = detailedOrderContent(withNames(parseOrder(raw), new Map([['zip12', 'ZIPLINE 12 CABLES']])))
  assert.equal(content, '[Pedido: 3 productos del catálogo]\n2 × ZIPLINE 12 CABLES (USD 100.57 c/u)\n1 × producto sin nombre (USD 75.71 c/u)\nTotal: USD 276.85\nPara el sábado')
  assert.equal(isPlaceholder(content), false)
  assert.equal(parseNotice(content), null)
})

test('orderNote: pregunta solo por lo que no se sabe', () => {
  const order = parseOrder(raw)
  assert.match(orderNote('[Pedido: 2 productos del catálogo]'), /pregúntale qué tours eligió/)
  assert.match(orderNote(detailedOrderContent(order)), /pregúntale qué tours eligió/)
  assert.match(orderNote(detailedOrderContent(withNames(order, new Map([['zip12', 'A']])))), /cuáles son los otros/)
  assert.match(orderNote(detailedOrderContent(withNames(order, new Map([['zip12', 'A'], ['night', 'B']])))), /no le preguntes qué tours/)
})

// Visto en Arenal el 31/12: su catalogo no tiene precios y salia "USD 0".
test('precio 0 es un producto sin precio, tambien en lo ya guardado', () => {
  const order = parseOrder({ product_items: [{ product_retailer_id: 'a', quantity: 3, item_price: 0, currency: 'USD' }] })
  assert.equal(order.items[0].price, null)
  const saved = { ...order, items: [{ ...order.items[0], price: 0 }] }
  for (const o of [order, saved]) {
    assert.equal(orderTotal(o), null)
    assert.equal(detailedOrderContent(o), '[Pedido: 3 productos del catálogo]\n3 × producto sin nombre')
  }
})
