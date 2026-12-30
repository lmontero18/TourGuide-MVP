// parseHistory: webhook `history` de la app WhatsApp Business. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { parseHistory, HISTORY_DECLINED_CODE } from '../lib/whatsapp/historyParse.ts'

const CLIENT = '50688887777'
const BUSINESS = '50670608714'

const chunk = (threads, metadata = { phase: 1, chunk_order: 1, progress: 40 }) => [{ metadata, threads }]

test('separa lo que escribio el cliente de lo que contesto la agencia', () => {
  const out = parseHistory(
    chunk([
      {
        id: CLIENT,
        messages: [
          { from: BUSINESS, id: 'wamid.2', timestamp: '1764000100', type: 'text', text: { body: 'Son $85' } },
          { from: CLIENT, id: 'wamid.1', timestamp: '1764000000', type: 'text', text: { body: 'Precio del rafting?' } },
        ],
      },
    ])
  )
  assert.equal(out.threads.length, 1)
  const [first, second] = out.threads[0].messages
  // Ordenados por fecha aunque Meta los mande desordenados.
  assert.deepEqual([first.wamid, first.role, first.content], ['wamid.1', 'user', 'Precio del rafting?'])
  assert.deepEqual([second.wamid, second.role], ['wamid.2', 'agent'])
  assert.equal(first.createdAt, new Date(1764000000 * 1000).toISOString())
})

test('telefono desde context.wa_id cuando falta id; fotos como placeholder', () => {
  const out = parseHistory(
    chunk([
      {
        context: { wa_id: CLIENT },
        messages: [
          { from: CLIENT, id: 'wamid.m', timestamp: '1764000000', type: 'media_placeholder' },
          { from: CLIENT, id: 'wamid.i', timestamp: '1764000001', type: 'image', image: { caption: 'mi hotel' } },
        ],
      },
    ])
  )
  assert.equal(out.threads[0].phone, CLIENT)
  assert.deepEqual(out.threads[0].messages.map((m) => m.content), ['[Archivo]', '[Imagen] mi hotel'])
})

test('salta mensajes sin fecha o vacios y chats sin telefono', () => {
  const out = parseHistory(
    chunk([
      { messages: [{ from: CLIENT, id: 'x', timestamp: '1764000000', type: 'text', text: { body: 'hola' } }] },
      {
        id: CLIENT,
        messages: [
          { from: CLIENT, id: 'a', type: 'text', text: { body: 'sin fecha' } },
          { from: CLIENT, id: 'b', timestamp: '1764000000', type: 'text', text: { body: '   ' } },
        ],
      },
    ])
  )
  assert.equal(out.threads.length, 0)
  assert.equal(out.skippedMessages, 3)
})

test('la agencia no quiso compartir el historial', () => {
  const out = parseHistory([{ errors: [{ code: HISTORY_DECLINED_CODE, title: 'History sync is turned off' }] }])
  assert.deepEqual(out.errorCodes, [HISTORY_DECLINED_CODE])
  assert.equal(out.threads.length, 0)
})

test('payload raro no rompe', () => {
  assert.doesNotThrow(() => parseHistory([null, 'x', { threads: 'no' }, { threads: [{ id: 5 }] }]))
})

test('tipos sin contenido para leer: errors y edit no se importan; interactive saca el texto; order es Pedido', () => {
  const out = parseHistory(
    chunk([
      {
        id: CLIENT,
        messages: [
          { from: CLIENT, id: 'e1', timestamp: '1764000000', type: 'errors', errors: [{ code: 131051 }] },
          { from: CLIENT, id: 'e2', timestamp: '1764000001', type: 'edit' },
          { from: BUSINESS, id: 'i1', timestamp: '1764000002', type: 'interactive', interactive: { type: 'button', body: { text: '¿Qué tour te interesa?' } } },
          { from: BUSINESS, id: 'i2', timestamp: '1764000003', type: 'interactive', interactive: { type: 'button' } },
          { from: CLIENT, id: 'o1', timestamp: '1764000004', type: 'order' },
        ],
      },
    ])
  )
  assert.deepEqual(out.threads[0].messages.map((m) => m.content), ['¿Qué tour te interesa?', '[Pedido]'])
  assert.equal(out.skippedMessages, 3)
})
