import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Logger } from '@/lib/logger'
import type { BotConfig } from '@/types'
import { hasFeature, hasProFeature, type OrgFeatureFlags } from '@/lib/features'
import { DEFAULT_TIMEZONE, handoffTimeNote } from './businessHours'
import { greetingMoment, greetingNote, type ChatMessage } from './greeting'
import { leadContext, type LeadCard } from './leadContext'
import { buildSystemPrompt } from './systemPrompt'

export interface PromptContextInput {
  orgId: string
  // null: una prueba desde Configuracion, sin conversacion guardada.
  conversationId: string | null
  contactName: string | null
  content: string
  mediaNote?: string | null
  // Lo que se hablo con el equipo mientras el bot estaba en pausa.
  chatNote?: string
  channelNote?: string
  languageNote?: string
  // El canal ya saludo al cliente (la pagina muestra su saludo): no repetirlo.
  greeted?: boolean
}

// El system prompt de este mensaje, con lo que se sabe ahora de la agencia y
// del cliente. El mismo para WhatsApp (askBot, por n8n) y el chat web.
export async function loadSystemPrompt(
  supabase: SupabaseClient,
  input: PromptContextInput,
  log: Logger
): Promise<{ systemPrompt: string; pickupsPro: boolean }> {
  const [{ data: org }, { data: lead }, { data: recent }, { count: pickupTours }] = await Promise.all([
    supabase
      .from('organizations')
      .select('prompt, bot_config, is_beta, features, plan')
      .eq('id', input.orgId)
      .single(),
    // Ficha del lead abierto: ver lib/bot/leadContext.ts. Si falla, el
    // bot responde igual sin ella.
    input.conversationId
      ? supabase
          .from('leads')
          .select('tour_interest, metadata')
          .eq('conversation_id', input.conversationId)
          .not('status', 'in', '(converted,lost)')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      : { data: null },
    // Saludo inicial / bienvenida de vuelta (flag botGreeting): la
    // charla de ahora y lo que hubo antes. Ver lib/bot/greeting.ts.
    input.conversationId
      ? supabase
          .from('messages')
          .select('role, created_at')
          .eq('conversation_id', input.conversationId)
          .order('created_at', { ascending: false })
          .limit(30)
      : { data: [] },
    // Recogidas cargadas: sin ninguna, el bot no tiene donde buscar la
    // hora y responde como Starter (el equipo confirma y pasa).
    supabase
      .from('pickup_tours')
      .select('tour_id', { count: 'exact', head: true })
      .eq('org_id', input.orgId),
  ])
  const leadNote = leadContext(lead as LeadCard | null)
  const greetCfg = org?.bot_config as BotConfig | null
  const greetNote = !input.greeted && hasFeature(org as OrgFeatureFlags | null, 'botGreeting')
    ? greetingNote({
        moment: greetingMoment((recent ?? []) as ChatMessage[]),
        greeting: greetCfg?.greeting,
        welcomeBack: greetCfg?.welcome_back === true,
        contactName: input.contactName,
      })
    : ''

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
  const pickupsPro = pickupsOn && hasProFeature(org as OrgFeatureFlags | null, 'pickups') && pickupsLoaded
  const systemPrompt = buildSystemPrompt({
    orgPrompt: org?.prompt ?? null,
    availabilityReply: hasFeature(org as OrgFeatureFlags | null, 'availabilityReply'),
    pickups: pickupsOn ? (pickupsPro ? 'pro' : 'starter') : null,
    bookingForm: hasFeature(org as OrgFeatureFlags | null, 'bookingForm') ? greetCfg?.booking_form : null,
    leadNote,
    greetNote,
    nowFormatted,
    timeNote,
    content: input.content,
    mediaNote: input.mediaNote,
    chatNote: input.chatNote,
    channelNote: input.channelNote,
    languageNote: input.languageNote,
  })

  return { systemPrompt, pickupsPro }
}
