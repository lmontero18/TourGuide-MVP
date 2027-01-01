import 'server-only'
import { createHash, randomBytes } from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { WebLang } from './config'

// Un chat sin abrir por tanto tiempo ya no se recupera: empieza uno nuevo.
const EXPIRES_DAYS = 90
// Se anota que lo esta viendo cada tanto, no en cada consulta.
const SEEN_EVERY_MS = 20_000

const hash = (token: string) => createHash('sha256').update(token).digest('hex')
const TOKEN = /^[\w-]{43}$/

export interface WebSession {
  id: string
  org_id: string
  contact_id: string
  conversation_id: string
  lang: WebLang
  last_seen_at: string | null
}

const COLUMNS = 'id, org_id, contact_id, conversation_id, lang, last_seen_at'

export async function findSession(
  service: SupabaseClient,
  orgId: string,
  token: string | null
): Promise<WebSession | null> {
  if (!token || !TOKEN.test(token)) return null
  const { data, error } = await service
    .from('web_chat_sessions')
    .select(`${COLUMNS}, created_at`)
    .eq('token_hash', hash(token))
    .eq('org_id', orgId)
    .maybeSingle()
  if (error) throw new Error(`web session lookup failed: ${error.message}`)
  if (!data) return null
  const used = Date.parse(data.last_seen_at ?? data.created_at)
  return Date.now() - used > EXPIRES_DAYS * 86_400_000 ? null : (data as WebSession)
}

// Devuelve el token en claro: es la unica vez que existe fuera del navegador.
export async function createSession(
  service: SupabaseClient,
  input: {
    orgId: string
    contactId: string
    conversationId: string
    lang: WebLang
    source: 'page' | 'email'
  }
): Promise<{ token: string; session: WebSession }> {
  const token = randomBytes(32).toString('base64url')
  const { data, error } = await service
    .from('web_chat_sessions')
    .insert({
      org_id: input.orgId,
      contact_id: input.contactId,
      conversation_id: input.conversationId,
      token_hash: hash(token),
      lang: input.lang,
      source: input.source,
      last_seen_at: input.source === 'page' ? new Date().toISOString() : null,
    })
    .select(COLUMNS)
    .single()
  if (error) throw new Error(`web session insert failed: ${error.message}`)
  return { token, session: data as WebSession }
}

export async function touchSession(service: SupabaseClient, session: WebSession): Promise<void> {
  if (session.last_seen_at && Date.now() - Date.parse(session.last_seen_at) < SEEN_EVERY_MS) return
  await service.from('web_chat_sessions').update({ last_seen_at: new Date().toISOString() }).eq('id', session.id)
}

// Idioma en que se abrio el chat de esta conversacion.
export async function conversationLang(service: SupabaseClient, conversationId: string): Promise<WebLang> {
  const { data } = await service
    .from('web_chat_sessions')
    .select('lang')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return data?.lang === 'en' ? 'en' : 'es'
}
