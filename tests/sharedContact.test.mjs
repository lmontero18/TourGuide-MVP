// sharedContactText: tarjeta de contacto compartida por WhatsApp. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { sharedContactText } from '../lib/whatsapp/historyParse.ts'

test('nombre y telefono', () => {
  assert.equal(
    sharedContactText([{ name: { formatted_name: 'Olger Cocos Tours' }, phones: [{ phone: '+506 8389 3336', wa_id: '50683893336' }] }]),
    '[Contacto: Olger Cocos Tours · +506 8389 3336]'
  )
})

test('sin telefono formateado usa el wa_id', () => {
  assert.equal(sharedContactText([{ name: { formatted_name: 'Ana' }, phones: [{ wa_id: '50688887777' }] }]), '[Contacto: Ana · +50688887777]')
})

test('varios contactos', () => {
  assert.equal(
    sharedContactText([{ name: { formatted_name: 'Ana' } }, { phones: [{ phone: '+1 512 555 0148' }] }]),
    '[Contacto: Ana, +1 512 555 0148]'
  )
})

test('sin datos o payload raro queda el marcador', () => {
  assert.equal(sharedContactText(undefined), '[Contacto]')
  assert.equal(sharedContactText([]), '[Contacto]')
  assert.equal(sharedContactText([{}]), '[Contacto]')
  assert.equal(sharedContactText('x'), '[Contacto]')
})

test('parseSharedContacts: lee lo que escribe sharedContactText', async () => {
  const { parseSharedContacts } = await import('../lib/whatsapp/placeholders.ts')
  assert.deepEqual(parseSharedContacts('[Contacto: Chosto · +506 8774 5540]'), [{ name: 'Chosto', phone: '+506 8774 5540' }])
  assert.deepEqual(parseSharedContacts('[Contacto: Ana · +1 555, +506 8888 7777, Pedro]'), [
    { name: 'Ana', phone: '+1 555' },
    { name: null, phone: '+506 8888 7777' },
    { name: 'Pedro', phone: null },
  ])
  assert.deepEqual(parseSharedContacts('[Contacto]'), [])
  assert.equal(parseSharedContacts('Hola [Contacto: x]'), null)
  assert.equal(parseSharedContacts('[Imagen]'), null)
})
