import 'server-only'
import OpenAI from 'openai'
import type { ContactKind } from '@/types'
import type { TranscriptLine } from '@/lib/leads/extract'

// ¿Quien escribe es un cliente o un negocio? Se pregunta una sola vez, cuando
// el bot pasa la conversacion a un humano (ver internal/bot-control). Mismo
// modelo barato que la ficha del lead (~$0.0003 por llamada).
const MODEL = process.env.LEADS_MODEL || 'gpt-4o-mini'

let client: OpenAI | null = null
function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY no está configurada')
  client ??= new OpenAI({ apiKey })
  return client
}

// Flag knownContacts: familia y amigos del dueño o del equipo cuentan como business: el bot no les
// contesta (decision de Luis, 10/12, con Cocos Tours: el numero de la agencia
// es el personal del dueño y le escriben su mama, proveedores y conocidos).
// La conversacion puede traer el historial del celular de la agencia.
const PERSONAL = `\n- business tambien: un familiar, amigo o conocido de alguien de la agencia que escribe por temas personales (familia, salud, saludos, favores, negocios propios), no por un tour. Si un familiar o amigo pregunta por un tour para si o para su grupo, es customer.
La conversación puede incluir mensajes viejos del celular de la agencia: úsalos para ver de qué hablan normalmente.`

const SYSTEM_PROMPT = `Lees una conversación de WhatsApp con una agencia de turismo y decides quién escribe.

- customer: un viajero o alguien que pregunta por tours, precios, fechas o reservas para sí, su familia, sus amigos o su grupo. También un cliente que ya reservó y pregunta por su propio viaje.
- business: otra empresa o profesional que NO viene a comprar un tour para sí. Por ejemplo: una agencia u operador que mandó clientes y pregunta por ellos o coordina las reservas de sus clientes; un proveedor (transporte, hotel, guía, restaurante) coordinando logística; alguien que ofrece servicios, publicidad o una alianza; un proveedor que cobra una factura; alguien que busca trabajo.{{PERSONAL}}

Ante la duda, responde customer: es mucho peor dejar a un cliente sin bot que dejar pasar a un negocio.`

// Ajuste por agencia (bot_config.partners_are_customers, flag
// partnersAsCustomers): agencias que venden por medio de hoteles y otras
// agencias. Ej. Efrain's Nature Tours (Quepos): 90% de las consultas son
// recepciones de hotel pidiendo disponibilidad para sus huespedes. Para esa
// agencia el hotel ES el cliente: necesita el bot de noche y su lead.
const PARTNERS_PROMPT = `Lees una conversación de WhatsApp con una agencia de turismo y decides quién escribe.

Esta agencia vende muchos tours por medio de hoteles y de otras agencias. Para ella, quien reserva para otros también es un cliente.

- customer: un viajero o alguien que pregunta por tours, precios, fechas, disponibilidad o reservas para sí, su familia, sus amigos o su grupo. También un hotel (recepción, conserjería), una agencia, un operador o un guía que pregunta por disponibilidad, precios o reservas para sus huéspedes o clientes, o que da seguimiento a una de esas reservas, aunque pida tarifa de agencia, neta o comisión. También un cliente que ya reservó y pregunta por su viaje.
- business: otra empresa o profesional que NO viene a reservar ni a preguntar por un tour. Por ejemplo: un proveedor (transporte, restaurante) coordinando logística propia de la agencia; alguien que ofrece servicios, publicidad o una alianza; un proveedor que cobra una factura; alguien que busca trabajo.{{PERSONAL}}

Si pregunta por un tour, fechas, cupos o precios para personas concretas, es customer aunque sea una empresa. Ejemplo: "Somos una agencia, tenemos un grupo de 8 para el manglar el 22, qué tarifa de agencia manejan?" → customer.

Ante la duda, responde customer: es mucho peor dejar a un cliente sin bot que dejar pasar a un negocio.`

export interface ClassifyOptions {
  // La agencia vende por medio de hoteles y agencias: esos cuentan como clientes.
  partnersAsCustomers?: boolean
  // Flag knownContacts: familia y amigos tambien cuentan como business.
  personal?: boolean
}

function systemPrompt(opts: ClassifyOptions): string {
  const base = opts.partnersAsCustomers ? PARTNERS_PROMPT : SYSTEM_PROMPT
  return base.replace('{{PERSONAL}}', opts.personal ? PERSONAL : '')
}

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['kind'],
  properties: { kind: { type: 'string', enum: ['customer', 'business'] } },
} as const

const ROLE_LABEL: Record<TranscriptLine['role'], string> = { user: 'Quien escribe', assistant: 'Bot', agent: 'Agente' }

export async function classifyContact(transcript: TranscriptLine[], opts: ClassifyOptions = {}): Promise<ContactKind> {
  const chat = transcript.map((m) => `${ROLE_LABEL[m.role]}: ${m.content}`).join('\n')
  const completion = await getClient().chat.completions.create({
    model: MODEL,
    temperature: 0,
    max_tokens: 20,
    messages: [
      { role: 'system', content: systemPrompt(opts) },
      { role: 'user', content: `Conversación:\n${chat}` },
    ],
    response_format: { type: 'json_schema', json_schema: { name: 'contact_kind', strict: true, schema: SCHEMA } },
  })
  const raw = JSON.parse(completion.choices[0]?.message?.content ?? '{}') as { kind?: unknown }
  return raw.kind === 'business' ? 'business' : 'customer'
}
