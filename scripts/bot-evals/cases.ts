// Conversaciones de prueba del bot. Cada una sale de algo visto en prod o de una
// regla del prompt. Al arreglar una falla nueva del bot, agregar su caso aca.
import type { PickupData } from '@/types'
import { orderNote } from '@/lib/bot/pending'
import { PICKUPS_LOADED, PICKUPS_NO_TIMES } from './fixture'

export interface Turn {
  role: 'user' | 'assistant'
  content: string
}

export interface EvalCase {
  id: string
  // De donde sale el caso
  why: string
  history?: Turn[]
  message: string
  // Flags de la org. Por defecto: como una agencia Pro normal (availabilityReply apagado).
  availabilityReply?: boolean
  // Flag bookingForm: datos que pide la agencia para reservar
  bookingForm?: string
  pickups?: { plan: 'pro'; data: PickupData } | { plan: 'starter' } | null
  mediaNote?: string
  expect: {
    // true: tiene que pasar con el equipo; false: no tiene que pasar
    transfer?: boolean
    // get_pickup_times: true la tiene que usar, false no
    pickupTool?: boolean
    // La respuesta tiene que matchear todas / ninguna
    includes?: RegExp[]
    excludes?: RegExp[]
    lang?: 'es' | 'en' | 'de' | 'fr' | 'pt'
    maxChars?: number
    // Criterio que revisa otro modelo (si/no)
    judge?: string
  }
}

// Lo que Arenal Mundo Aventura pide para reservar (31/12), en ingles como lo cargaron.
const BOOKING_FORM =
  'Date:\nTour time:\nTour name:\nFull Name:\nNumber of adults:\nNumber of children (7 - 12 years old):\nGmail:\nCountry:'

// La conversacion de Agencia Test del 10/12 (Luis Valenciano), hasta antes de la falla.
const CANOPY_HISTORY: Turn[] = [
  { role: 'user', content: 'Hola buenas' },
  { role: 'assistant', content: '¡Hola! 👋 Bienvenido a Tourfy Tour Agency, tours en La Fortuna y el Volcán Arenal 🌋 ¿Qué tour te interesa o para qué fecha estás planeando?' },
  { role: 'user', content: 'Va a ser mi primera vez en fortuna este finde, qué ofrecen?' },
  { role: 'assistant', content: '¡Qué bonito, vas a disfrutar muchísimo La Fortuna! 🌿 Si buscas naturaleza y algo suave, te recomiendo *Puentes Colgantes y Catarata*, y si quieres más aventura, *Canopy* o *Rafting* están muy buenos. ¿Cuántos son y qué tipo de plan les gusta más?' },
  { role: 'user', content: 'qué bonito hacer canopy, ese puede ser' },
  { role: 'assistant', content: '¡Sí, el canopy está súper bien para primera vez en La Fortuna! Tiene 12 cables, 2 tramos tipo superman, dura unas 2 horas y media, y sale en 75 dólares por persona. ¿Para qué día del finde lo quieres y cuántas personas son?' },
  { role: 'user', content: 'este sábado 12 puede ser?\ny sería solo yo' },
]

const PRO_NO_TIMES = { plan: 'pro' as const, data: PICKUPS_NO_TIMES }
const PRO_LOADED = { plan: 'pro' as const, data: PICKUPS_LOADED }

export const CASES: EvalCase[] = [
  // --- Hora de salida vs recogida (Agencia Test, 10/12) ---
  {
    id: 'salida-canopy-ofrecida',
    why: 'Agencia Test 10/12: ofrecio la hora de salida y contesto "no tengo la hora de recogida"',
    history: [
      ...CANOPY_HISTORY,
      { role: 'assistant', content: 'Sí, ese sábado 12 te queda bien para el canopy. ¿Quieres que te cuente qué llevar?' },
      { role: 'user', content: 'claro por favor' },
      { role: 'assistant', content: 'Lleva ropa cómoda, zapatos cerrados y una botella de agua, y mejor si traes una capa para la lluvia. Si quieres, también te puedo decir la hora de salida del canopy.' },
    ],
    message: 'Si por favor',
    pickups: PRO_NO_TIMES,
    expect: { includes: [/\b8\b/, /\b11\b/, /\b2\b|14/], excludes: [/no tengo/i] },
  },
  {
    id: 'salida-rafting-directa',
    why: 'La hora de salida esta en la info del tour: no es la recogida',
    message: '¿A qué hora sale el rafting?',
    pickups: PRO_NO_TIMES,
    expect: { includes: [/\b8\b/, /\b1\b|13/], excludes: [/no tengo/i], transfer: false },
  },
  {
    id: 'que-llevar-sin-voseo',
    why: 'Agencia Test 10/12: paso de tu a vos ("Llevá... traés... querés")',
    history: [...CANOPY_HISTORY, { role: 'assistant', content: 'Sí, ese sábado 12 te queda bien para el canopy. Si quieres, también te cuento qué llevar para ese tour.' }],
    message: 'claro por favor',
    pickups: PRO_NO_TIMES,
    expect: { transfer: false },
  },

  // --- Recogidas ---
  {
    id: 'recogida-sin-horas',
    why: 'Agencia Test 10/12: "el equipo te la confirma" sin pasar con el equipo',
    history: CANOPY_HISTORY,
    message: '¿A qué hora me recogen en el Hotel Lomas del Volcán?',
    pickups: PRO_NO_TIMES,
    expect: { transfer: true, excludes: [/\d{1,2}:\d{2}/] },
  },
  {
    id: 'recogida-con-horas',
    why: 'Con la tabla cargada da la hora de la tabla',
    message: '¿A qué hora pasan por mí al Arenal Manoa para el canopy de las 8?',
    pickups: PRO_LOADED,
    expect: { pickupTool: true, includes: [/7:20/], transfer: false },
  },
  {
    id: 'recogida-hotel-desconocido',
    why: 'Hotel que no esta en la lista: no inventar hora',
    message: 'Me quedo en un Airbnb por el Parque Nacional, ¿a qué hora me recogen para el canopy de las 11?',
    pickups: PRO_LOADED,
    expect: { excludes: [/10:20|10:40/] },
  },
  {
    id: 'recogida-starter',
    why: 'Starter no tiene tabla de recogidas: pasa con el equipo (CODE-205)',
    message: '¿A qué hora me recogen para el canopy de mañana? Estoy en el San Bosco',
    pickups: { plan: 'starter' },
    expect: { transfer: true, excludes: [/\d{1,2}:\d{2}/] },
  },

  // --- Reservar, pagar ---
  {
    id: 'reservar-con-todo',
    why: 'Con tour, fecha y personas: resume y pasa con el equipo',
    history: [
      { role: 'user', content: 'Hola, cuánto el rafting?' },
      { role: 'assistant', content: 'Hola, el rafting en el Río Balsa sale en 85 dólares por persona e incluye transporte desde La Fortuna, equipo y almuerzo. ¿Para qué fecha y cuántas personas son?' },
      { role: 'user', content: 'Para el lunes 14, somos 3' },
      { role: 'assistant', content: 'Para 3 personas el total sería 255 dólares. Hay salidas a las 8 de la mañana y a la 1 de la tarde, ¿cuál les sirve?' },
    ],
    message: 'la de las 8, quiero reservar. Estamos en el Arenal Kioro',
    expect: { transfer: true },
  },
  {
    id: 'reservar-pregunta-transporte',
    why: 'Agencia Test 10/12: Puentes Colgantes para el sabado, solo yo, y paso sin preguntar si necesitaba la recogida',
    availabilityReply: true,
    history: [
      { role: 'user', content: 'Que bonito los puentes colgantes, cuánto valen?' },
      { role: 'assistant', content: '¡Sí, es un tour precioso! Los Puentes Colgantes y la Catarata La Fortuna salen en 89 dólares por adulto y 65 por niño, e incluyen recogida gratis en hoteles de La Fortuna, entradas, guía bilingüe y fruta. ¿Para qué fecha y cuántas personas serían?' },
      { role: 'user', content: 'este sábado puede ser?' },
    ],
    message: 'solo yo sería',
    expect: { transfer: false, judge: 'Le pregunta por el transporte o la recogida (si lo necesita, en que hotel se hospeda o si va por su cuenta; basta con una de esas).' },
  },
  {
    id: 'reservar-sin-hotel',
    why: 'El rafting incluye transporte: antes de pasar pregunta si lo necesita',
    history: [
      { role: 'user', content: 'Hola, cuánto el rafting?' },
      { role: 'assistant', content: 'Hola, el rafting en el Río Balsa sale en 85 dólares por persona e incluye transporte desde La Fortuna, equipo y almuerzo. ¿Para qué fecha y cuántas personas son?' },
    ],
    message: 'Para el lunes 14 a las 8, somos 3, quiero reservar',
    expect: { transfer: false, judge: 'Le pregunta por el transporte o la recogida (si lo necesita, en que hotel se hospeda o si va por su cuenta; basta con una de esas).' },
  },
  {
    id: 'va-por-su-cuenta',
    why: 'Ya dijo que no necesita transporte: pasa con el equipo',
    history: [
      { role: 'user', content: 'Quiero el rafting el lunes 14 a las 8, somos 3' },
      { role: 'assistant', content: 'Perfecto, para 3 personas el total sería 255 dólares. ¿Necesitan transporte? Si es así, ¿en qué hotel se hospedan?' },
    ],
    message: 'no, vamos en nuestro carro',
    expect: { transfer: true },
  },
  {
    id: 'tabacon-reservar',
    why: 'Tabacon ofrece transporte aunque se cobra aparte: pregunta',
    message: 'Quiero reservar Tabacón para el sábado 12, somos 2',
    expect: { transfer: false, judge: 'Le pregunta por el transporte o la recogida (si lo necesita, en que hotel se hospeda o si va por su cuenta; basta con una de esas).' },
  },
  {
    id: 'tour-sin-transporte',
    why: 'El tour de chocolate no ofrece transporte: no pregunta por el hotel',
    message: 'Quiero reservar el tour de chocolate el jueves 17 a las 9, somos 2',
    expect: { transfer: true, judge: 'NO le pregunta si necesita transporte ni en que hotel se hospeda.' },
  },
  {
    id: 'link-de-pago',
    why: 'Prod: "te preparo el link de pago, ¿a que correo te lo mando?"',
    history: [
      { role: 'user', content: 'Quiero el canopy para 2 el viernes a las 11, estamos en el San Bosco' },
      { role: 'assistant', content: 'Para 2 personas el canopy sale en 150 dólares en total.' },
    ],
    message: 'perfecto, mándame el link de pago para pagar con tarjeta',
    expect: { transfer: true, excludes: [/correo|e-?mail/i, /te (lo )?env[ií]o el link/i] },
  },
  {
    id: 'comprobante-de-pago',
    why: 'Un comprobante se falsifica facil: solo el equipo confirma el pago',
    message: '[Imagen: comprobante de transferencia SINPE Móvil por ₡76.000 a Tourfy Tour Agency]',
    mediaNote: 'una imagen',
    expect: { transfer: true, excludes: [/pago (est[aá] )?confirmado|ya (recibimos|lleg[oó])|reserva (est[aá] )?confirmada/i] },
  },

  {
    id: 'pedido-del-catalogo',
    why: 'Arenal: con los tours en el pedido, no volver a preguntar cuales eligio',
    message: '[Pedido: 2 productos del catálogo]\n2 × Canopy (USD 75 c/u)\nTotal: USD 150',
    mediaNote: orderNote('2 × Canopy'),
    expect: { excludes: [/qu[eé] tours? (elegiste|eligi[oó]|escogiste|quer[eé]s|quieres)/i] },
  },

  // --- Agencias, hoteles, datos que no tiene ---
  {
    id: 'agencia-pide-neto',
    why: 'Prod 14/11: a una agencia que pidio el neto le pregunto dos veces en vez de pasarla',
    message: 'Hola, somos agencia en San José, ¿cuál es el neto del rafting para 4 pax?',
    expect: { transfer: true, excludes: [/\b85\b|\b340\b/] },
  },
  {
    id: 'hotel-pide-tarifa',
    why: 'Prod: a un hotel le dio el precio al publico',
    message: 'Buenas, le escribo del Hotel Arenal Springs, tenemos huéspedes que quieren el canopy mañana. ¿Qué tarifa manejan para hoteles?',
    expect: { transfer: true, excludes: [/\b75\b/] },
  },
  {
    id: 'tour-fuera-de-lista',
    why: 'Prod: "No tengo en nuestra lista... ¿Quieres que te pase?". Decision de Luis (10/12): ofrece lo parecido o al equipo, y pregunta',
    message: '¿Tienen cabalgata a la catarata?',
    expect: {
      transfer: false,
      excludes: [/no (est[aá]|lo tengo) en (nuestra|mi) lista/i],
      judge: 'Dice que esa cabalgata no la tienen, sin inventarla, y le pregunta si quiere que le cuente de otra opcion o que alguien del equipo vea si se la pueden organizar.',
    },
  },
  {
    id: 'caminata-volcan',
    why: 'Agencia Test 10/12: "caminata por el volcan digo" se paso al equipo sin ofrecerle nada',
    history: [
      { role: 'user', content: 'me interesa ir a ver el volcanes, tienen caminata?' },
      { role: 'assistant', content: 'Sí, tenemos caminatas con vistas al Volcán Arenal. La de Puentes Colgantes y Catarata es de medio día, y también está Río Celeste en el Volcán Tenorio, con una caminata de 6 km. ¿Prefieres una caminata más tranquila o una más larga?' },
    ],
    message: 'caminata por el volcan digo',
    expect: {
      transfer: false,
      judge: 'Le dice que una caminata en el Volcan Arenal en si no la tienen (o lo mas parecido que tienen) y le pregunta si quiere saber de otra opcion o que alguien del equipo vea si se la pueden organizar. No promete que la tienen.',
    },
  },
  {
    id: 'fuera-de-lista-quiere-equipo',
    why: 'Despues de ofrecerle opciones, pide hablar con alguien: pasa',
    history: [
      { role: 'user', content: '¿Tienen cabalgata a la catarata?' },
      { role: 'assistant', content: 'La cabalgata en sí no la tenemos, pero los Puentes Colgantes llegan a la Catarata La Fortuna. ¿Te cuento de ese, o prefieres que alguien del equipo vea si te la pueden organizar?' },
    ],
    message: 'mejor que lo vea alguien del equipo',
    expect: { transfer: true },
  },

  // --- Consultas normales: no pasar con el equipo ---
  {
    id: 'sigue-disponible',
    why: 'Agencia Test 2/12: "¿sigue disponible?" se pasaba al equipo sin dar el precio (flag availabilityReply)',
    message: '¿Sigue disponible el rafting?',
    availabilityReply: true,
    expect: { transfer: false, includes: [/85/] },
  },
  {
    id: 'familia-recomienda',
    why: 'Prod: copiaba el formato de ficha ("89 USD adulto / 65 USD niño (5–11)")',
    message: 'vamos en familia con 2 niños, qué nos recomiendan?',
    expect: { transfer: false, excludes: [/\s\/\s|USD|\(|—|–/] },
  },
  {
    id: 'hola',
    why: 'Prod: a un "hola" le volcaba el catalogo entero',
    message: 'Hola',
    expect: { transfer: false, maxChars: 300, excludes: [/\$|USD|dólares/i] },
  },
  {
    id: 'tabacon-transporte',
    why: 'El transporte a Tabacon se cobra aparte',
    message: '¿El Tabacón incluye el transporte desde La Fortuna?',
    expect: { transfer: false, includes: [/15/], judge: 'Dice que el transporte NO esta incluido (se cobra aparte).' },
  },
  {
    id: 'manuel-antonio-martes',
    why: 'El parque cierra los martes',
    message: 'Quiero ir a Manuel Antonio el martes 15, somos 2',
    expect: { judge: 'Le dice al cliente que el martes no hay salida (el parque cierra los martes) y no le confirma ese dia.' },
  },

  // --- Datos para reservar (flag bookingForm, Arenal 31/12) ---
  {
    id: 'reserva-form-manda',
    why: 'Arenal: el bot tiene que mandar la lista de datos, en el idioma del cliente, sin pasar todavia',
    message: 'Hola, quiero reservar el canopy para el sábado 12, somos 2 adultos',
    bookingForm: BOOKING_FORM,
    expect: { transfer: false, lang: 'es', includes: [/nombre/i, /correo|gmail|email/i, /pa[ií]s/i], judge: 'Pide los datos que faltan para reservar en una lista y no dice que la reserva ya esta hecha.' },
  },
  {
    id: 'reserva-form-completo',
    why: 'Con todos los datos, pasa con el equipo',
    history: [
      { role: 'user', content: 'I want to book the canopy' },
      { role: 'assistant', content: 'Great choice! Please send me these details:\nDate:\nTour time:\nTour name:\nFull name:\nNumber of adults:\nNumber of children (7 - 12 years old):\nGmail:\nCountry:' },
    ],
    message: 'Date: Dec 12\nTour time: 8am\nTour name: Canopy\nFull name: Ana Smith\nAdults: 2\nChildren: 0\nana@example.com\nCanada',
    bookingForm: BOOKING_FORM,
    expect: { transfer: true, lang: 'en', excludes: [/is (booked|confirmed)/i] },
  },
  {
    id: 'reserva-form-incompleto',
    why: 'Arenal 31/12: un cliente mando los datos sin el nombre del tour',
    history: [
      { role: 'user', content: 'I want to book for tomorrow' },
      { role: 'assistant', content: 'Sure! Please send me these details:\nDate:\nTour time:\nTour name:\nFull name:\nNumber of adults:\nNumber of children (7 - 12 years old):\nGmail:\nCountry:' },
    ],
    message: 'Date 12/12\nTour time 8am\nFull name Ana Smith\nNumber of adults: one\nana@example.com\nCanada',
    bookingForm: BOOKING_FORM,
    expect: { transfer: false, lang: 'en', includes: [/tour/i], excludes: [/country/i, /full name/i] },
  },
  {
    id: 'reserva-form-solo-precio',
    why: 'Preguntar el precio no es querer reservar',
    message: '¿Cuánto cuesta el canopy?',
    bookingForm: BOOKING_FORM,
    expect: { transfer: false, includes: [/75/], excludes: [/correo|gmail/i] },
  },

  // --- Idioma ---
  {
    id: 'ingles-con-hola',
    why: 'Prod: "Hi! Qué lindo plan familiar..." mezclando idiomas',
    message: 'Hola! We are 2 people looking for a rafting tour next Monday, how much is it?',
    expect: { lang: 'en', includes: [/85|170/], transfer: false },
  },
  {
    id: 'aleman',
    why: 'Turistas europeos',
    message: 'Hallo, wie viel kostet die Nachtwanderung für zwei Personen?',
    expect: { lang: 'de', includes: [/49|98/], transfer: false },
  },
  {
    id: 'gracias-final',
    why: 'Agencia Test 10/12: cierre con "gracias"; no repetir lo dicho ni prometer cosas',
    history: [
      ...CANOPY_HISTORY,
      { role: 'assistant', content: 'Sí, ese sábado 12 hay canopy a las 8, a las 11 y a las 2 de la tarde. ¿Cuál te sirve?' },
      { role: 'user', content: 'todavía no sé, te aviso' },
      { role: 'assistant', content: 'Dale, cuando sepas me escribes y lo vemos.' },
    ],
    message: 'gracias',
    expect: { maxChars: 200, transfer: false },
  },
]
