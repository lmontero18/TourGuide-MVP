import 'server-only'
import OpenAI from 'openai'
import type { BookingSignal, LeadDetails, LeadIntent } from '@/types'
import { findBookingSignal } from './bookingSignal'
import { cleanText } from './emptyValue'

// Extractor de la ficha del lead. gpt-4o-mini: sacar campos a un JSON es una
// tarea simple y cuesta ~$0.0005 por llamada (ver doc de costos de IA).
const MODEL = process.env.LEADS_MODEL || 'gpt-4o-mini'

let client: OpenAI | null = null
function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY no está configurada')
  client ??= new OpenAI({ apiKey })
  return client
}

export interface ExtractedLead extends LeadDetails {
  tour_interest: string | null
  intent: LeadIntent | null
  summary: string | null
  next_step: string | null
  // Flag bookingPrompt: parece vendido, y la fecha del mensaje que lo prueba.
  booking?: { signal: BookingSignal; at: string } | null
}

export interface TranscriptLine {
  role: 'user' | 'assistant' | 'agent'
  content: string
  created_at?: string
}

// Estatico y primero: OpenAI cachea el prefijo (mas barato en cada llamada).
const SYSTEM_PROMPT = `Eres el asistente de CRM de una agencia de turismo. Lees una conversación de WhatsApp entre un cliente, el bot de la agencia y a veces un agente humano, y completas la ficha del cliente.

Devuelve SOLO lo que la conversación dice. Si un dato no aparece, usa null. Nunca inventes fechas, precios ni cantidades.

Campos:
- tour_interest: el tour o los tours que le interesan AL CLIENTE. Si coincide con un tour del catálogo, usa ese nombre exacto. Varios tours separados por " + ". Los tours que el bot o el agente solo ofrecieron o recomendaron no cuentan si el cliente no dijo que le interesan. Si pide algo que no está en el catálogo, escribe lo que pidió, con sus palabras (ej. "Caminata por el volcán"). Si el cliente pidió recomendaciones y el bot le recomendó un tour, ese tour NO es su interés hasta que el cliente diga que le gusta o pregunte por él: hasta entonces, null. Ejemplo: Cliente "algo que recomienden?" → Bot "los Puentes Colgantes son una buena opción" → tour_interest = null.
- travel_date: la fecha o el rango en que quiere hacer el tour, como lo diría una persona ("sábado 14 de noviembre", "15 al 18 de marzo", "fechas flexibles en diciembre"). Si dice "este sábado", resuélvelo con la fecha de hoy que te paso.
- group_size: cuántas personas y quiénes ("2 adultos + 2 niños (8 y 10)", "pareja", "grupo de 12").
- quote: el precio que se le cotizó o que se habló, con moneda ("$150 total", "$45 por persona"). El último que se mencionó.
- pickup: dónde recogerlo o desde dónde sale (hotel, ciudad).
- needs: necesidades especiales (alimentación, movilidad, idioma del guía, niños pequeños, mascotas).
- language: idioma en que escribe el cliente, en español ("Español", "Inglés", "Francés").
- intent: browsing = solo pregunta o curiosea; quoting = pide precios para fechas o grupo concretos; ready = quiere reservar, pregunta cómo pagar o manda un comprobante. Si no hay suficiente, null.
- summary: 1 o 2 frases para que un vendedor entienda el caso sin leer el chat. Quién es, qué quiere, cuándo y cuánto. Sin saludos.
- next_step: la próxima acción concreta para el equipo ("Enviar datos de pago y confirmar cupos", "Verificar el pago de $150 en el banco"). Si el cliente mandó un comprobante, el paso es verificarlo: nunca lo des por pagado.

Escribe los campos en español, aunque el cliente escriba en otro idioma.`

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['tour_interest', 'travel_date', 'group_size', 'quote', 'pickup', 'needs', 'language', 'intent', 'summary', 'next_step'],
  properties: {
    tour_interest: { type: ['string', 'null'] },
    travel_date: { type: ['string', 'null'] },
    group_size: { type: ['string', 'null'] },
    quote: { type: ['string', 'null'] },
    pickup: { type: ['string', 'null'] },
    needs: { type: ['string', 'null'] },
    language: { type: ['string', 'null'] },
    intent: { type: ['string', 'null'], enum: ['browsing', 'quoting', 'ready', null] },
    summary: { type: ['string', 'null'] },
    next_step: { type: ['string', 'null'] },
  },
} as const

// Flag leadContact: datos que el cliente manda para reservar.
const CONTACT_PROMPT = `

Campos extra, solo lo que el CLIENTE escribió sobre sí mismo o su reserva:
- travel_time: la hora a la que quiere el tour ("8:00 a. m.", "en la tarde"). No es la hora de recogida.
- full_name: nombre completo de quien reserva, tal como lo escribió. El nombre de otra persona o del agente no cuenta.
- email: su correo, copiado exacto. Nunca el de la agencia.
- country: su país, si lo dijo. Nunca lo adivines por el idioma ni por el teléfono.`

const CONTACT_KEYS = ['travel_time', 'full_name', 'email', 'country'] as const
// Chat web: no hay un telefono en el contacto, solo el que escriba.
const WEB_PROMPT = `
- phone: su teléfono o WhatsApp, copiado exacto, si lo escribió.`

// Flag bookingPrompt. La evidencia se comprueba contra el chat en findBookingSignal.
const BOOKING_PROMPT = `

Señal de venta, solo para preguntarle al equipo si ya reservó:
- booking_signal: receipt = el Cliente mandó un comprobante de pago a la agencia; said_paid = el Cliente dice que YA pagó, transfirió o depositó; team_confirmed = el Agente (nunca el Bot) dice que la reserva quedó confirmada, que recibió el pago, o se despide dando la reserva por hecha ("los esperamos el martes a las 8"). Si hay varias, la más reciente. null si el pago es a futuro ("mañana pago", "¿cómo pago?"), si solo pregunta o pide datos, si el pago falló, si el comprobante es de otro comercio, si el Agente lo condiciona ("cuando pague queda confirmada") o si después se canceló.
- booking_evidence: las primeras palabras (máximo 15) del mensaje que lo prueba, copiadas exactas y sin el nombre de quien habla. null si booking_signal es null.`

const BOOKING_PROPERTIES = {
  booking_signal: { type: ['string', 'null'], enum: ['receipt', 'said_paid', 'team_confirmed', null] },
  booking_evidence: { type: ['string', 'null'] },
} as const

const nullableText = { type: ['string', 'null'] } as const

const CONTACT_SCHEMA = {
  ...SCHEMA,
  required: [...SCHEMA.required, ...CONTACT_KEYS],
  properties: { ...SCHEMA.properties, travel_time: nullableText, full_name: nullableText, email: nullableText, country: nullableText },
}

const WEB_SCHEMA = {
  ...CONTACT_SCHEMA,
  required: [...CONTACT_SCHEMA.required, 'phone'],
  properties: { ...CONTACT_SCHEMA.properties, phone: nullableText },
}

const ROLE_LABEL: Record<TranscriptLine['role'], string> = {
  user: 'Cliente',
  assistant: 'Bot',
  agent: 'Agente',
}

const clip = (v: unknown, max: number) => cleanText(v)?.slice(0, max) ?? null

export async function extractLead(input: {
  transcript: TranscriptLine[]
  tourNames: string[]
  today: string
  timezone: string
  // Contexto extra para el modelo (ej. cliente que vuelve tras una reserva).
  note?: string
  // Flag leadContact: sacar tambien nombre completo, correo, pais y hora.
  contact?: boolean
  // Chat web: los datos de contacto siempre, y el telefono que escriba.
  web?: boolean
  // Flag bookingPrompt: detectar si parece vendido.
  booking?: boolean
}): Promise<ExtractedLead> {
  const contact = input.contact || input.web
  const catalog = input.tourNames.length ? input.tourNames.slice(0, 100).join('\n') : '(sin catálogo)'
  const chat = input.transcript.map((m) => `${ROLE_LABEL[m.role]}: ${m.content}`).join('\n')

  const system = [SYSTEM_PROMPT, contact && CONTACT_PROMPT, input.web && WEB_PROMPT, input.booking && BOOKING_PROMPT].filter(Boolean).join('')
  const base = input.web ? WEB_SCHEMA : contact ? CONTACT_SCHEMA : SCHEMA
  const schema = input.booking
    ? { ...base, required: [...base.required, ...Object.keys(BOOKING_PROPERTIES)], properties: { ...base.properties, ...BOOKING_PROPERTIES } }
    : base

  const completion = await getClient().chat.completions.create({
    model: MODEL,
    temperature: 0,
    max_tokens: 600,
    messages: [
      { role: 'system', content: system },
      {
        role: 'user',
        content: `Hoy es ${input.today} (zona horaria ${input.timezone}).\n\nCatálogo de tours:\n${catalog}\n\n${input.note ? `${input.note}\n\n` : ''}Conversación:\n${chat}`,
      },
    ],
    response_format: { type: 'json_schema', json_schema: { name: 'lead_card', strict: true, schema } },
  })

  const raw = JSON.parse(completion.choices[0]?.message?.content ?? '{}') as Record<string, unknown>
  const intent = raw.intent === 'browsing' || raw.intent === 'quoting' || raw.intent === 'ready' ? raw.intent : null
  return {
    tour_interest: clip(raw.tour_interest, 200),
    travel_date: clip(raw.travel_date, 120),
    group_size: clip(raw.group_size, 120),
    quote: clip(raw.quote, 120),
    pickup: clip(raw.pickup, 200),
    needs: clip(raw.needs, 300),
    language: clip(raw.language, 40),
    intent,
    summary: clip(raw.summary, 600),
    next_step: clip(raw.next_step, 300),
    ...(contact
      ? {
          travel_time: clip(raw.travel_time, 60),
          full_name: clip(raw.full_name, 120),
          email: clip(raw.email, 160),
          country: clip(raw.country, 60),
        }
      : {}),
    ...(input.web ? { phone: clip(raw.phone, 40) } : {}),
    ...(input.booking ? { booking: findBookingSignal(raw.booking_signal, raw.booking_evidence, input.transcript) } : {}),
  }
}
