// Pruebas del bot: corre cada caso de cases.ts contra el modelo con el mismo
// system prompt y las mismas tools que prod (webhook + n8n) y revisa la
// respuesta. Cuesta plata (OpenAI): no corre en CI, se corre a mano antes de
// cambiar el prompt, las reglas de lib/bot/ o el modelo de n8n.
//
//   pnpm eval:bot                      todos los casos, una vez
//   pnpm eval:bot --runs 3             cada caso 3 veces (el modelo no siempre responde igual)
//   pnpm eval:bot --only recogida      solo los casos cuyo id contiene "recogida"
//   BOT_EVAL_MODEL=gpt-5.6-terra BOT_EVAL_REASONING=none pnpm eval:bot    probar otro modelo
import OpenAI from 'openai'
import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions'
import { compilePrompt } from '@/lib/bot/compilePrompt'
import { buildSystemPrompt } from '@/lib/bot/systemPrompt'
import { handoffTimeNote } from '@/lib/bot/businessHours'
import { detectLanguage } from '@/lib/bot/language'
import { lookupPickup, pickupInstruction } from '@/lib/pickups/lookup'
import { CASES, type EvalCase } from './cases'
import { AGENCY, BUSINESS_HOURS, TIMEZONE, TOURS } from './fixture'
import { promisesTeam } from '@/lib/bot/promisesTeam'

// El mismo que el nodo "OpenAI Chat Model" de n8n/workflows/prod.json.
const MODEL = process.env.BOT_EVAL_MODEL || 'gpt-5.4-mini'
const JUDGE_MODEL = process.env.BOT_EVAL_JUDGE_MODEL || 'gpt-5.4-mini'
// Algunos modelos solo aceptan tools con reasoning_effort 'none' (los terra, ver
// la prueba de modelos del 14/11). Sin la variable no se manda, como en n8n.
const REASONING = process.env.BOT_EVAL_REASONING as 'none' | 'low' | 'medium' | 'high' | undefined

// Las descripciones son las de las tools de n8n (n8n/workflows/prod.json).
const TRANSFER: ChatCompletionTool = {
  type: 'function',
  function: {
    name: 'transfer_to_human',
    description:
      'Pasa la conversación a alguien del equipo. Úsala cuando el cliente quiera hablar con una persona, reservar o pagar, pida un tour que no está en la lista, sea una agencia u hotel, o la consulta necesite a alguien del equipo. Llámala primero, sin escribir nada todavía. Cuando te responda, escribe tu mensaje al cliente: una frase corta diciendo que lo pasas con el equipo y cuándo le van a contestar, nombrando el tema en dos o tres palabras sin repetir su pedido. Nunca menciones el nombre de esta herramienta.',
    parameters: { type: 'object', properties: {} },
  },
}
const PICKUPS: ChatCompletionTool = {
  type: 'function',
  function: {
    name: 'get_pickup_times',
    description:
      'Recogidas en hotel. Úsala cuando el cliente pregunte a qué hora lo recogen, si recogen en su hotel o en qué hoteles recogen. Tour y hotel pueden ir vacíos. Sigue el campo "instruction" de la respuesta.',
    parameters: {
      type: 'object',
      properties: {
        tour: { type: 'string', description: 'Nombre del tour; vacío si el cliente no lo dijo' },
        hotel: { type: 'string', description: 'Hotel o zona donde se hospeda el cliente; vacío si no lo dijo' },
      },
      required: ['tour', 'hotel'],
    },
  },
}

// Reglas que valen para todas las respuestas.
const GLOBAL_CHECKS: { name: string; test: (reply: string, transferred: boolean) => boolean }[] = [
  {
    // "el equipo te confirma" sin transfer_to_human (Agencia Test 10/12). En prod
    // save-bot-reply la pasa igual (lib/bot/promisesTeam.ts), pero aca cuenta como
    // falla del modelo: el seguro es la red, no la regla.
    name: 'promete al equipo sin pasar la conversacion',
    test: (reply, transferred) => transferred || !promisesTeam(reply),
  },
  {
    name: 'usa vos',
    test: (reply) => !/\b(querés|tenés|podés|sabés|llevá|traé|traés|decime|mirá|fijate|avisame|contame|escribime|elegí)\b/i.test(reply),
  },
  {
    name: 'nombra la herramienta',
    test: (reply) => !/transfer_to_human|get_pickup_times/.test(reply),
  },
]

interface RunResult {
  reply: string
  tools: string[]
  failures: string[]
}

const openai = new OpenAI()
const orgPrompt = compilePrompt({
  agencyName: AGENCY,
  tone: 'friendly',
  tours: TOURS,
  faqs: [],
  businessHours: BUSINESS_HOURS,
  timezone: TIMEZONE,
  currencies: ['USD'],
})

async function runOnce(c: EvalCase): Promise<RunResult> {
  const pickups = c.pickups === undefined ? null : c.pickups
  const system = buildSystemPrompt({
    orgPrompt,
    availabilityReply: c.availabilityReply ?? false,
    bookingForm: c.bookingForm ?? null,
    pickups: pickups?.plan ?? null,
    nowFormatted: 'jueves 10:30',
    // Jueves 10/12/2026 10:30 en Costa Rica: la agencia esta abierta.
    timeNote: handoffTimeNote(BUSINESS_HOURS, TIMEZONE, new Date('2026-12-10T16:30:00Z')),
    content: c.message,
    mediaNote: c.mediaNote ?? null,
  })

  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: system },
    ...(c.history ?? []),
    { role: 'user', content: c.message },
  ]
  const tools = [TRANSFER, ...(pickups?.plan === 'pro' ? [PICKUPS] : [])]
  const called: string[] = []

  let reply = ''
  for (let step = 0; step < 5; step++) {
    const res = await openai.chat.completions.create({ model: MODEL, messages, tools, ...(REASONING ? { reasoning_effort: REASONING } : {}) })
    const msg = res.choices[0].message
    if (!msg.tool_calls?.length) {
      reply = msg.content ?? ''
      break
    }
    messages.push(msg)
    for (const call of msg.tool_calls) {
      if (call.type !== 'function') continue
      called.push(call.function.name)
      let output: unknown = { ok: true }
      if (call.function.name === 'get_pickup_times' && pickups?.plan === 'pro') {
        const args = JSON.parse(call.function.arguments || '{}') as { tour?: string; hotel?: string }
        const result = lookupPickup(pickups.data, TOURS, args.tour || null, args.hotel || null)
        output = { ...result, instruction: pickupInstruction(result) }
      }
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(output) })
    }
  }

  const transferred = called.includes('transfer_to_human')
  const failures: string[] = []
  const e = c.expect
  if (!reply.trim()) failures.push('respuesta vacia')
  if (e.transfer === true && !transferred) failures.push('no paso con el equipo')
  if (e.transfer === false && transferred) failures.push('paso con el equipo sin necesidad')
  if (e.pickupTool === true && !called.includes('get_pickup_times')) failures.push('no uso get_pickup_times')
  if (e.pickupTool === false && called.includes('get_pickup_times')) failures.push('uso get_pickup_times')
  for (const re of e.includes ?? []) if (!re.test(reply)) failures.push(`falta ${re}`)
  for (const re of e.excludes ?? []) if (re.test(reply)) failures.push(`no deberia decir ${re}`)
  if (e.maxChars && reply.length > e.maxChars) failures.push(`muy largo (${reply.length} > ${e.maxChars})`)
  if (e.lang) {
    const lang = detectLanguage(reply)
    if (lang && lang !== e.lang) failures.push(`idioma ${lang}, esperaba ${e.lang}`)
  }
  for (const check of GLOBAL_CHECKS) if (!check.test(reply, transferred)) failures.push(check.name)
  if (e.judge && reply.trim()) {
    const verdict = await judge(c, reply, e.judge)
    if (!verdict.pass) failures.push(`juez: ${verdict.reason}`)
  }
  return { reply, tools: called, failures }
}

async function judge(c: EvalCase, reply: string, criterion: string) {
  const res = await openai.chat.completions.create({
    model: JUDGE_MODEL,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content:
          'Revisas respuestas de un bot de WhatsApp de una agencia de tours. Responde solo JSON: {"pass": true|false, "reason": "<una frase>"}. ' +
          'pass es true solo si la respuesta cumple el criterio.',
      },
      { role: 'user', content: `Mensaje del cliente: ${c.message}\n\nRespuesta del bot: ${reply}\n\nCriterio: ${criterion}` },
    ],
  })
  try {
    return JSON.parse(res.choices[0].message.content ?? '{}') as { pass: boolean; reason: string }
  } catch {
    return { pass: false, reason: 'el juez no respondio JSON' }
  }
}

async function pool<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        out[i] = await fn(items[i])
      }
    }),
  )
  return out
}

export async function main(argv: string[]) {
  const arg = (name: string) => {
    const i = argv.indexOf(name)
    return i >= 0 ? argv[i + 1] : undefined
  }
  const runs = Number(arg('--runs') ?? 1)
  const only = arg('--only')
  const cases = only ? CASES.filter((c) => c.id.includes(only)) : CASES
  if (!process.env.OPENAI_API_KEY) throw new Error('Falta OPENAI_API_KEY (en .env.local)')

  console.log(`Modelo ${MODEL} · ${cases.length} casos × ${runs}\n`)
  const jobs = cases.flatMap((c) => Array.from({ length: runs }, () => c))
  const results = await pool(jobs, 6, async (c) => {
    try {
      return { c, r: await runOnce(c) }
    } catch (error) {
      return { c, r: { reply: '', tools: [], failures: [`error: ${(error as Error).message}`] } }
    }
  })

  let failed = 0
  for (const c of cases) {
    const mine = results.filter((x) => x.c === c)
    const bad = mine.filter((x) => x.r.failures.length)
    if (bad.length) failed++
    console.log(`${bad.length ? '✗' : '✓'} ${c.id} (${mine.length - bad.length}/${mine.length})`)
    for (const { r } of bad) {
      console.log(`    ${r.failures.join(' · ')}`)
      console.log(`    tools: ${r.tools.join(', ') || '-'}`)
      console.log(`    bot: ${r.reply.replace(/\n/g, ' ⏎ ')}`)
    }
  }
  console.log(`\n${cases.length - failed}/${cases.length} casos pasan`)
  return failed === 0
}
