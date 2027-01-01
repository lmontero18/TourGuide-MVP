// Chat web: reglas puras. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { asksContact, findEmail, inkOn, isVisitorName, publicWebChat, visitorName, webLang } from '../lib/webchat/config.ts'
import { groupByChannel } from '../lib/metrics/channels.ts'
import { sanitizeReply } from '../lib/bot/sanitizeReply.ts'
import { hasWebChat } from '../lib/features.ts'

const org = { name: 'Arenal', logo: null, initials: 'AR', tours: [{ id: 'a', name: 'Canopy' }, { id: 'b', name: 'Rappel' }] }

test('config: sin nada guardado salen los valores por defecto', () => {
  const c = publicWebChat({ ...org, settings: undefined })
  assert.equal(c.color, '#1d6b45')
  assert.equal(c.side, 'right')
  assert.equal(c.greeting.es, '¡Hola! ¿Qué tour te interesa?')
  assert.deepEqual(c.tours, [])
})

test('config: tours en el orden elegido, sin los borrados; color malo no pasa', () => {
  const c = publicWebChat({ ...org, settings: { tours: ['b', 'x', 'a'], color: 'red;}', greeting: { es: ' Hola ', en: '' } } })
  assert.deepEqual(c.tours, ['Rappel', 'Canopy'])
  assert.equal(c.color, '#1d6b45')
  assert.equal(c.greeting.es, 'Hola')
  assert.equal(c.greeting.en, 'Hi! Which tour are you interested in?')
})

test('el texto se lee sobre cualquier color', () => {
  assert.equal(inkOn('#1d6b45'), '#ffffff')
  assert.equal(inkOn('#ffd400'), '#17211b')
})

test('visitante sin nombre', () => {
  assert.ok(isVisitorName(visitorName(123456)))
  assert.equal(isVisitorName('Laura Mora'), false)
  assert.equal(isVisitorName(null), false)
})

test('idioma: inglés si empieza con en', () => {
  assert.equal(webLang('en-US'), 'en')
  assert.equal(webLang('es-CR'), 'es')
  assert.equal(webLang(null), 'es')
})

test('correo dentro de un texto', () => {
  assert.equal(findEmail('soy Laura, Laura.M@Gmail.com.'), 'laura.m@gmail.com')
  assert.equal(findEmail('no tengo'), null)
})

test('pedir el correo no es pasar el chat', () => {
  assert.ok(asksContact('Claro, te paso con el equipo. ¿Me dejas tu nombre y tu correo?'))
  assert.ok(asksContact('Could you leave your email?'))
  assert.equal(asksContact('Ya te paso con el equipo.'), false)
  assert.equal(asksContact('¿Para cuántas personas?'), false)
})

test('respuesta limpia: sin guiones largos, links intactos, sin razonamiento', () => {
  assert.equal(sanitizeReply('Sale a las 8 — dura 3 h', false), 'Sale a las 8, dura 3 h')
  assert.equal(sanitizeReply('Mira https://a.com/es/tour', false), 'Mira https://a.com/es/tour')
  assert.equal(sanitizeReply('The user wants a price', true), null)
  assert.equal(sanitizeReply('  ', false), null)
})

test('métricas: por canal y sin mezclar monedas', () => {
  const [wa, web] = groupByChannel([
    { status: 'converted', amount: 100, currency: 'USD', channel: 'whatsapp' },
    { status: 'new', amount: 50, currency: 'USD', channel: null },
    { status: 'converted', amount: 80, currency: 'USD', channel: 'web' },
    { status: 'converted', amount: 9000, currency: 'CRC', channel: 'web' },
  ])
  assert.deepEqual(wa, { channel: 'whatsapp', leads: 2, sales: 1, amount: { USD: 100 } })
  assert.deepEqual(web, { channel: 'web', leads: 2, sales: 2, amount: { USD: 80, CRC: 9000 } })
})

test('solo Pro, aunque el flag plans esté apagado', () => {
  assert.equal(hasWebChat({ is_beta: false, features: ['webChat'], plan: 'starter' }), false)
  assert.equal(hasWebChat({ is_beta: false, features: ['webChat'], plan: 'pro' }), true)
  assert.equal(hasWebChat({ is_beta: false, features: [], plan: 'pro' }), false)
})
