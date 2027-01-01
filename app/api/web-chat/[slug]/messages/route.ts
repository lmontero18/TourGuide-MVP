import { after, NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import { z } from 'zod'
import { createLogger } from '@/lib/logger'
import { checkRateLimit } from '@/lib/ratelimit'
import { createServiceClient } from '@/lib/supabase/server'
import { WEB_LANGS, WEB_MESSAGE_MAX } from '@/lib/webchat/config'
import { visitorEmail } from '@/lib/webchat/emailReply'
import { processWebMessage, saveWebMessage, startWebChat, tooManyNewChats } from '@/lib/webchat/inbound'
import { webChatOrg } from '@/lib/webchat/org'
import { findSession, touchSession } from '@/lib/webchat/session'

// El chat de la pagina: lo llama nuestro propio iframe (/web-chat/<slug>), asi
// que no lleva CORS. Quien es el visitante lo dice su token (Authorization), que
// solo abre SU conversacion: nunca se acepta un id de conversacion del cliente.
// Los errores van como codigo; el texto lo pone el chat en su idioma.

// La respuesta del bot se genera en after(): modelo + herramientas.
export const maxDuration = 90

const log = createLogger({ route: 'web-chat/messages' })
const MESSAGES = 60
// Pasado esto el bot ya no va a contestar: dejar de mostrar "Escribiendo...".
const TYPING_MS = 90_000

const postSchema = z.object({
  text: z.string().trim().min(1).max(WEB_MESSAGE_MAX),
  lang: z.enum(WEB_LANGS),
})

type Params = { params: Promise<{ slug: string }> }

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })
const ipOf = (request: NextRequest) =>
  request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown'
const tokenOf = (request: NextRequest) => request.headers.get('authorization')?.replace(/^Bearer /, '') ?? null

function unexpected(error: unknown, slug: string) {
  log.error('web chat request failed', { error, slug })
  Sentry.captureException(error, { tags: { route: 'web-chat/messages' } })
  return fail('failed', 500)
}

// Con el primer mensaje nace la sesion: la respuesta trae su token.
export async function POST(request: NextRequest, { params }: Params) {
  const { slug } = await params
  const parsed = postSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  if (!(await checkRateLimit('webChatSend', ipOf(request)))) return fail('limited', 429)

  try {
    const service = await createServiceClient()
    const org = await webChatOrg(service, slug)
    if (!org) return fail('not_found', 404)
    if (!(await checkRateLimit('webChatOrg', org.id))) return fail('limited', 429)

    let session = await findSession(service, org.id, tokenOf(request))
    let token: string | undefined
    if (!session) {
      if (await tooManyNewChats(service, org.id)) {
        log.warn('web chat new chats limit', { org_id: org.id })
        return fail('limited', 429)
      }
      ;({ token, session } = await startWebChat(service, org.id, parsed.data.lang))
    }
    const current = session
    const message = await saveWebMessage(service, current, parsed.data.text)
    after(() => processWebMessage(service, current, message.id, log.child({ org_id: org.id })))
    after(() => touchSession(service, current))
    return NextResponse.json({ id: message.id, at: message.created_at, ...(token ? { token } : {}) })
  } catch (error) {
    return unexpected(error, slug)
  }
}

const FROM: Record<string, 'visitor' | 'bot' | 'team'> = { user: 'visitor', assistant: 'bot', agent: 'team' }

// Consulta cada pocos segundos mientras el chat esta abierto. `last` = ultimo
// mensaje que ya tiene: si no hay nada nuevo no viajan los mensajes. `seen=1` =
// lo esta mirando (si no, la respuesta del equipo le llega por correo).
export async function GET(request: NextRequest, { params }: Params) {
  const { slug } = await params
  if (!(await checkRateLimit('webChatIp', ipOf(request)))) return fail('limited', 429)
  try {
    const service = await createServiceClient()
    const org = await webChatOrg(service, slug)
    if (!org) return fail('not_found', 404)
    const session = await findSession(service, org.id, tokenOf(request))
    // Token vencido o de un chat borrado: el navegador empieza de cero.
    if (!session) return fail('no_session', 401)

    if (request.nextUrl.searchParams.get('seen') === '1') after(() => touchSession(service, session))
    const body = await chatState(service, session.conversation_id, request.nextUrl.searchParams.get('last'))
    return NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return unexpected(error, slug)
  }
}

async function chatState(service: SupabaseClient, conversationId: string, known: string | null) {
  const [conv, latest] = await Promise.all([
    service.from('conversations').select('bot_active, status').eq('id', conversationId).single(),
    service
      .from('messages')
      .select('id, role, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])
  if (conv.error) throw new Error(`web chat state failed: ${conv.error.message}`)
  const last = latest.data
  const state = {
    typing: conv.data.bot_active && last?.role === 'user' && Date.now() - Date.parse(last.created_at) < TYPING_MS,
    team: !conv.data.bot_active,
    email: !conv.data.bot_active && !!(await visitorEmail(service, conversationId)),
  }
  if (!last || last.id === known) return state

  const { data, error } = await service
    .from('messages')
    .select('id, role, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(MESSAGES)
  if (error) throw new Error(`web chat messages failed: ${error.message}`)
  return {
    ...state,
    messages: (data ?? [])
      .reverse()
      .map((m) => ({ id: m.id, from: FROM[m.role] ?? 'team', text: m.content, at: m.created_at })),
  }
}
