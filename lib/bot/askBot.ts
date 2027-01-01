import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import type { Logger } from '@/lib/logger'
import { loadSystemPrompt } from './promptContext'

async function callN8nBot(
  params: {
    org_id: string
    conversation_id: string
    contact_phone: string
    phone_number_id: string
    access_token: string
    message: string
    system_prompt: string
    n8n_secret: string
    callback_base_url: string
  },
  log: Logger
) {
  const url = process.env.N8N_WEBHOOK_URL
  if (!url) {
    log.warn('N8N_WEBHOOK_URL not set — bot call skipped')
    return
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': process.env.N8N_WEBHOOK_SECRET ?? '',
      },
      body: JSON.stringify(params),
      // Si N8N se cuelga no podemos bloquear el after() del webhook.
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) {
      log.error('callN8nBot: N8N returned non-2xx', {
        status: res.status,
        conversation_id: params.conversation_id,
      })
      Sentry.captureMessage('callN8nBot: N8N returned non-2xx', {
        level: 'error',
        tags: { route: 'bot/askBot', org_id: params.org_id },
        extra: { status: res.status },
      })
    }
  } catch (error) {
    // El bot no respondera este mensaje — critico para el producto, pero no
    // se relanza: el lote puede traer mas mensajes. El chat queda sin
    // leer en el celular de la agencia (solo save-bot-reply lo marca).
    log.error('callN8nBot failed', { error, conversation_id: params.conversation_id })
    Sentry.captureException(error, {
      tags: { route: 'bot/askBot', org_id: params.org_id },
    })
  }
}

export interface AskBotInput {
  orgId: string
  conversationId: string
  contactPhone: string
  phoneNumberId: string
  contactName: string | null
  content: string
  mediaNote?: string | null
  // Lo que se hablo con el equipo mientras el bot estaba en pausa.
  chatNote?: string
}

// Le pide al bot (n8n) que conteste `content`. Lo usan el webhook, con cada
// mensaje, y answerPending, al devolverle un chat. Quien llama decide si el
// bot tiene que contestar.
export async function askBot(supabase: SupabaseClient, input: AskBotInput, log: Logger): Promise<void> {
  const { systemPrompt } = await loadSystemPrompt(supabase, input, log)

  const { getMessagingToken } = await import('@/lib/whatsapp/token')
  const tok = getMessagingToken()

  // Desde CODE-151 el token central es la UNICA fuente (ya no hay fallback
  // a whatsapp_accounts.access_token). Si falta el env var, n8n recibe un
  // Bearer vacio y Graph responde 401: el bot deja de contestar sin que
  // nada mas lo delate. Que sea ruidoso.
  if (!tok) {
    log.error('META_SYSTEM_USER_TOKEN not configured — el bot no puede responder')
    Sentry.captureMessage('META_SYSTEM_USER_TOKEN missing', {
      level: 'fatal',
      tags: { route: 'bot/askBot', org_id: input.orgId },
    })
  }

  await callN8nBot(
    {
      org_id: input.orgId,
      conversation_id: input.conversationId,
      contact_phone: input.contactPhone,
      phone_number_id: input.phoneNumberId,
      access_token: tok,
      message: input.content,
      system_prompt: systemPrompt,
      n8n_secret: process.env.N8N_INTERNAL_SECRET ?? '',
      callback_base_url: process.env.TOURGUIDE_API_URL ?? '',
    },
    log
  )
}
