import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import type { Logger } from '@/lib/logger'
import type { BotConfig } from '@/types'
import { hasFeature, hasProFeature, type OrgFeatureFlags } from '@/lib/features'
import { DEFAULT_TIMEZONE, handoffTimeNote } from './businessHours'
import { greetingMoment, greetingNote, type ChatMessage } from './greeting'
import { leadContext, type LeadCard } from './leadContext'
import { buildSystemPrompt } from './systemPrompt'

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
  const [{ data: org }, { data: lead }, { data: recent }, { count: pickupTours }] = await Promise.all([
    supabase
      .from('organizations')
      .select('prompt, bot_config, is_beta, features, plan')
      .eq('id', input.orgId)
      .single(),
    // Ficha del lead abierto: ver lib/bot/leadContext.ts. Si falla, el
    // bot responde igual sin ella.
    supabase
      .from('leads')
      .select('tour_interest, metadata')
      .eq('conversation_id', input.conversationId)
      .not('status', 'in', '(converted,lost)')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    // Saludo inicial / bienvenida de vuelta (flag botGreeting): la
    // charla de ahora y lo que hubo antes. Ver lib/bot/greeting.ts.
    supabase
      .from('messages')
      .select('role, created_at')
      .eq('conversation_id', input.conversationId)
      .order('created_at', { ascending: false })
      .limit(30),
    // Recogidas cargadas: sin ninguna, el bot no tiene donde buscar la
    // hora y responde como Starter (el equipo confirma y pasa).
    supabase
      .from('pickup_tours')
      .select('tour_id', { count: 'exact', head: true })
      .eq('org_id', input.orgId),
  ])
  const leadNote = leadContext(lead as LeadCard | null)
  const greetCfg = org?.bot_config as BotConfig | null
  const greetNote = hasFeature(org as OrgFeatureFlags | null, 'botGreeting')
    ? greetingNote({
        moment: greetingMoment((recent ?? []) as ChatMessage[]),
        greeting: greetCfg?.greeting,
        welcomeBack: greetCfg?.welcome_back === true,
        contactName: input.contactName,
      })
    : ''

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

  // Hora actual en la timezone de la org: se pega al system_prompt
  // por-request (no se persiste) para que el bot pueda informar
  // cuando derive a un humano — ver lib/bot/compilePrompt.ts.
  // timezone es user-configurable y no se valida contra IANA en el
  // schema del API — un valor invalido no debe tumbar la respuesta
  // del bot, solo perder el contexto de hora (fallback al default).
  const orgTimezone = (org?.bot_config as BotConfig | null)?.timezone || DEFAULT_TIMEZONE
  let nowFormatted: string
  try {
    nowFormatted = new Intl.DateTimeFormat('es', {
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: orgTimezone,
    }).format(new Date())
  } catch (error) {
    log.warn('invalid bot_config.timezone, falling back to default', {
      timezone: orgTimezone,
      error,
    })
    nowFormatted = new Intl.DateTimeFormat('es', {
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: DEFAULT_TIMEZONE,
    }).format(new Date())
  }
  // Abierto/cerrado y cuando abre, calculado aca (no por el modelo): el
  // bot lo usa al pasar con el equipo. Ver lib/bot/businessHours.ts.
  const businessHours = (org?.bot_config as BotConfig | null)?.business_hours
  let timeNote: string
  try {
    timeNote = handoffTimeNote(businessHours, orgTimezone)
  } catch {
    timeNote = handoffTimeNote(businessHours, DEFAULT_TIMEZONE)
  }
  // Pro con horas cargadas: get_pickup_times. Sin horas o en Starter: el
  // equipo confirma la hora y pasa. Visto en Agencia Test (10/12): con
  // hoteles cargados pero sin horas, el bot buscaba, no encontraba nada y
  // prometia que el equipo confirmaba sin pasar la conversacion.
  const pickupsOn = hasFeature(org as OrgFeatureFlags | null, 'pickups')
  const pickupsLoaded = (pickupTours ?? 0) > 0
  const systemPrompt = buildSystemPrompt({
    orgPrompt: org?.prompt ?? null,
    availabilityReply: hasFeature(org as OrgFeatureFlags | null, 'availabilityReply'),
    pickups: pickupsOn ? (hasProFeature(org as OrgFeatureFlags | null, 'pickups') && pickupsLoaded ? 'pro' : 'starter') : null,
    bookingForm: hasFeature(org as OrgFeatureFlags | null, 'bookingForm') ? greetCfg?.booking_form : null,
    leadNote,
    greetNote,
    nowFormatted,
    timeNote,
    content: input.content,
    mediaNote: input.mediaNote,
    chatNote: input.chatNote,
  })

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
