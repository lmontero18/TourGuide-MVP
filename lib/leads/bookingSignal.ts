import type { BookingSignal, LeadMetadata } from '@/types'

// Señal de venta (flag bookingPrompt): la IA lee que el cliente pago o que el
// equipo confirmo, y el chat pregunta "¿Ya reservó?". Nunca marca sola.

interface SourceMessage {
  role: string
  content: string
  created_at?: string
}

const SIGNALS: readonly string[] = ['said_paid', 'receipt', 'team_confirmed'] satisfies BookingSignal[]
const MIN_EVIDENCE = 4

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

// La IA copia el mensaje que prueba la venta. Si ese mensaje no existe, o no lo
// escribio quien corresponde (el bot nunca confirma una venta), no hay señal.
// La fecha es la del mensaje: un "Todavía no" posterior la apaga.
export function findBookingSignal(
  signal: unknown,
  evidence: unknown,
  messages: SourceMessage[]
): { signal: BookingSignal; at: string } | null {
  if (typeof signal !== 'string' || !SIGNALS.includes(signal) || typeof evidence !== 'string') return null
  const wanted = plain(evidence)
  if (wanted.length < MIN_EVIDENCE) return null
  const role = signal === 'team_confirmed' ? 'agent' : 'user'
  const source = messages.findLast((m) => m.role === role && !!m.created_at && plain(m.content).includes(wanted))
  return source?.created_at ? { signal: signal as BookingSignal, at: source.created_at } : null
}

// Señal sin contestar de un lead abierto; null = no preguntar.
export function pendingBookingSignal(
  lead: { status: string; metadata: LeadMetadata | null } | null | undefined
): BookingSignal | null {
  if (!lead || lead.status === 'converted' || lead.status === 'lost') return null
  const { booking_signal: signal, booking_signal_at: at, booking_dismissed_at: dismissed } = lead.metadata ?? {}
  if (!signal || !at) return null
  return dismissed && new Date(at) <= new Date(dismissed) ? null : signal
}
