// Chat web: reglas puras. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { asksContact, findEmail, givesContact, inkOn, isVisitorName, needsContact, publicWebChat, visitorName, webChatSnippet, webLang } from '../lib/webchat/config.ts'
import { groupByChannel } from '../lib/metrics/channels.ts'
import { sanitizeReply } from '../lib/bot/sanitizeReply.ts'
import { hasWebChat } from '../lib/features.ts'
import { customerLang } from '../lib/bot/language.ts'
import { WEB_TEXTS } from '../lib/webchat/texts.ts'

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
  assert.equal(hasWebChat({ is_beta: false, features: [], plan: 'pro' }), true)
})

test('contacto: correo o teléfono, no una fecha ni un precio', () => {
  assert.ok(givesContact('Laura, laura@x.com'))
  assert.ok(givesContact('mi whatsapp es +506 8888-7777'))
  assert.equal(givesContact('somos 2 personas y seria 12 de febrero'), false)
  assert.equal(givesContact('el 12/02/2027 a las 8:00'), false)
  assert.equal(givesContact('el 2027-02-12'), false)
})

// La conversación de Luis en la cuenta de prueba (1/1): pasaba sin pedir nada.
test('antes de pasar hay que pedir el contacto, una sola vez', () => {
  const chat = [
    { role: 'user', content: 'que hay en manuel antonio?' },
    { role: 'assistant', content: '¿Para qué fecha exacta de febrero y cuántas personas son?' },
    { role: 'user', content: 'somos 2 personas y seria 12 de febrero' },
  ]
  assert.ok(needsContact(chat))
  const asked = { role: 'assistant', content: '¿Me dejas tu nombre y tu correo, o tu WhatsApp, para que te contesten?' }
  assert.equal(needsContact([...chat, asked]), false)
  assert.equal(needsContact([...chat, { role: 'assistant', content: 'Me faltan estos datos:\nNombre completo:\nCorreo:\nPaís:' }]), false)
  assert.equal(needsContact([{ role: 'user', content: 'quiero reservar, soy ana@x.com' }]), false)
})

// Sin data- ni src en la etiqueta: los plugins de caché de WordPress los rompían.
test('el código que pega la agencia carga chat.js con su agencia', () => {
  const code = webChatSnippet('https://www.tourfy.app', 'mi-agencia')
  assert.match(code, /^<script>.*<\/script>$/)
  const added = []
  const document = { createElement: () => ({}), head: { appendChild: (s) => added.push(s) } }
  new Function('document', code.replace(/<\/?script>/g, ''))(document)
  assert.deepEqual(added, [{ src: 'https://www.tourfy.app/chat.js?agencia=mi-agencia', async: true }])
})

test('idioma: el boton de un tour con nombre en español no cambia el idioma', () => {
  const user = (content) => ({ role: 'user', content })
  const bot = (content) => ({ role: 'assistant', content })
  const lang = (recent, pending = 1, fallback = 'en') => customerLang(recent, pending, fallback, WEB_TEXTS)
  const tour = user(WEB_TEXTS.en.tourMessage('Manuel Antonio Full Day desde La Fortuna'))
  assert.deepEqual(lang([tour]), { lang: 'en', sure: true })
  assert.deepEqual(lang([user(WEB_TEXTS.en.tourMessage('Caminata a la Catarata de La Fortuna y el volcán con almuerzo'))]), { lang: 'en', sure: true })
  assert.deepEqual(lang([user(WEB_TEXTS.es.tourMessage('Full Day Rafting'))], 1, 'en'), { lang: 'es', sure: true })
  // Corto: no se nota, sigue el de antes o el del chat.
  assert.deepEqual(lang([user('2, Feb 12'), bot('ok'), tour], 1, 'es'), { lang: 'en', sure: true })
  assert.deepEqual(lang([user('Canopy')]), { lang: 'en', sure: false })
  // La charla de Luis (1/1): al pedir el correo paso a español.
  const chat = [user('feb 12 2 people'), bot('What date?'), user('sounds good!'), bot('Sure'), tour]
  assert.deepEqual(lang(chat, 1, 'es'), { lang: 'en', sure: true })
  assert.deepEqual(lang([user('Laura, laura@example.com'), bot('Your email?'), ...chat]), { lang: 'en', sure: true })
  assert.deepEqual(lang([user('Laura, laura@example.com'), bot('Your email?'), user('feb 12 2 people')]), { lang: 'en', sure: true })
  // Una palabra de otro idioma: queda a criterio del bot.
  assert.deepEqual(lang([user('gracias!'), bot('ok'), tour]), { lang: 'en', sure: false })
  assert.deepEqual(lang([user('quiero info')]), { lang: 'es', sure: false })
  // Cambia de idioma con sus palabras, tambien justo despues del boton.
  assert.deepEqual(lang([user('hola, quiero ir con mi familia'), tour], 2), { lang: 'es', sure: true })
  assert.deepEqual(lang([user('Wie viel kostet das für zwei Personen?')]), { lang: 'de', sure: true })
})
