import 'server-only'

import OpenAI from 'openai'
import type { SheetGrid } from '@/lib/pickups/parseSheet'

// Tabla de recogidas en PDF (hotel × tour). La IA solo la pasa a texto celda
// por celda; agrupar por zonas y leer las horas lo hace el mismo codigo que el
// Excel (buildPickupDraft). La agencia revisa todo antes de guardar.
// Modelo propio y no OPENAI_MODEL: con gpt-4o-mini se saltaba las tablas de
// los operadores (probado 30/12/2026); gpt-5.6-terra las lee todas.
const MODEL = process.env.OPENAI_PICKUPS_MODEL || 'gpt-5.6-terra'

let client: OpenAI | null = null
function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY no está configurada')
  client ??= new OpenAI({ apiKey })
  return client
}

const SYSTEM_PROMPT = `Transcribes tablas de horarios de recogida en hotel de una agencia de tours.
La tabla tiene los hoteles en la primera columna y los tours arriba; cada celda es la hora de recogida.

Reglas:
- Copia cada celda EXACTAMENTE como esta escrita. No corrijas, no redondees, no inventes horas. Si una celda esta vacia, "".
- Si una celda tiene varias horas (una por salida), separalas con "/" en el orden en que aparecen: "7:45/14:45".
- La primera fila de cada tabla es el encabezado: la primera celda es "Hotel" (o lo que diga) y las demas los nombres de los tours.
- Cada fila siguiente: el nombre del hotel y luego una celda por tour, en el mismo orden del encabezado. Todas las filas con la misma cantidad de celdas que el encabezado.
- Si la tabla sigue en otra pagina, juntala en una sola.
- Transcribe TODAS las tablas del documento, no solo la primera. Si hay tablas separadas de otras empresas u operadores (por ejemplo con un titulo "PICK UP <EMPRESA>"), cada una va en su propia hoja con el nombre de la empresa. La tabla de la agencia va primero.
- Ignora titulos, notas, logos y texto que no sea parte de la tabla.`

const RESPONSE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['sheets'],
  properties: {
    sheets: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'rows'],
        properties: {
          name: { type: 'string' },
          rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } },
        },
      },
    },
  },
} as const

export async function readPickupPdf(filename: string, dataUrl: string): Promise<SheetGrid[]> {
  const completion = await getClient().chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Esta es la tabla de recogidas de la agencia. Transcribila.' },
          { type: 'file', file: { filename, file_data: dataUrl } } as unknown as OpenAI.Chat.Completions.ChatCompletionContentPart,
        ],
      },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'pickup_table', strict: true, schema: RESPONSE_SCHEMA },
    },
  })

  const raw = completion.choices[0]?.message?.content
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as { sheets?: SheetGrid[] }
    return (parsed.sheets ?? []).filter((s) => Array.isArray(s.rows) && s.rows.length)
  } catch {
    return []
  }
}
