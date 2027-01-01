import type { OrderData } from '@/lib/whatsapp/order'
// owner = dueño/CEO de la agencia: solo ve Metricas, no escribe nada y el
// equipo no lo ve. Lo crea Tourfy (docs/owner-accounts.md).
export type Role = 'admin' | 'agent' | 'owner'
export type ConversationStatus = 'open' | 'resolved' | 'pending'
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'converted' | 'lost'
export type MessageRole = 'user' | 'assistant' | 'agent'
// customer = viajero; business = agencia/proveedor/socio (bot apagado, sin leads).
export type ContactKind = 'customer' | 'business'
export type MediaType = 'image' | 'video' | 'document' | 'sticker'
export type PlanType = 'starter' | 'pro'
export type OrgStatus = 'active' | 'inactive' | 'suspended'
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid'

export interface Organization {
  id: string
  name: string
  slug: string
  prompt: string | null
  faqs: FAQ[]
  tours: Tour[]
  business_info: BusinessSection[]
  bot_config: BotConfig
  plan: PlanType
  status: OrgStatus
  onboarded_at: string | null
  // Ultima modificacion de cada seccion de Tours y preguntas.
  knowledge_edits?: KnowledgeEdits
  // Logo arriba del menu (flag orgBranding), en el bucket publico org-logos.
  logo_path?: string | null
  created_at: string
  updated_at: string
}

// "by" = nombre de quien modifico o, sin nombre, su correo.
export interface KnowledgeEdit {
  at: string
  by: string
}
export type KnowledgeSection = 'tours' | 'faqs' | 'business_info' | 'pickups'
export type KnowledgeEdits = Partial<Record<KnowledgeSection, KnowledgeEdit>>

export type BotTone = 'formal' | 'friendly' | 'casual'

export interface BusinessHours {
  start: string  // HH:MM 24h format
  end: string    // HH:MM 24h format
}

// Horario semanal: weekdays (Lu-Vi) y weekend (Sa-Do) por separado.
// weekend: null = cerrado el fin de semana.
export interface WeeklyBusinessHours {
  weekdays: BusinessHours
  weekend: BusinessHours | null
  // Flag hoursByDay: un rango por dia (null = cerrado), indice 0 = domingo
  // (Date.getDay). Si esta, manda sobre weekdays/weekend, que se siguen
  // guardando (lunes y sabado) para lo que lee el formato de antes.
  days?: (BusinessHours | null)[]
}

export interface BotConfig {
  buffer_seconds?: number
  default_lang?: string
  timezone?: string
  // Formato viejo (BusinessHours) convive con el nuevo (WeeklyBusinessHours)
  // en orgs que no resavearon todavia — normalizar con
  // lib/bot/businessHours.ts:normalizeBusinessHours antes de usar.
  business_hours?: BusinessHours | WeeklyBusinessHours
  tone?: BotTone
  greeting?: string  // primer mensaje sugerido del bot. Se incluye en el prompt compilado.
  // Flag `afterHoursOnly`: dentro del horario de atencion el bot no contesta y
  // el chat queda esperando al equipo; fuera de horario contesta normal.
  after_hours_only?: boolean
  // Flag `botGreeting`: si un cliente vuelve despues de 30+ dias, el bot lo
  // saluda "¡que bueno tenerte de vuelta!" (lib/bot/greeting.ts).
  welcome_back?: boolean
  // Flag `bookingForm`: datos que el bot le pide al cliente que quiere reservar,
  // tal como los escribe la agencia (lib/bot/limits.ts).
  booking_form?: string
  // Flag `partnersAsCustomers`: hoteles y agencias que reservan para sus
  // huespedes cuentan como clientes al clasificar el contacto
  // (lib/contacts/classify.ts), no como negocio.
  partners_are_customers?: boolean
  // Monedas en que cobra la agencia: [principal, segunda?]. Con dos, cada
  // precio del tour tiene monto en las dos y el bot da el de la principal.
  currencies?: string[]
  // Chat web (flag `webChat`): como se ve el bot en la pagina de la agencia.
  web_chat?: WebChatSettings
}

// Lo que no esta puesto sale con el valor de lib/webchat/config.ts.
export interface WebChatSettings {
  enabled?: boolean
  color?: string                          // #rrggbb
  greeting?: { es?: string; en?: string }
  button?: { es?: string; en?: string }
  side?: 'right' | 'left'
  tours?: string[]                        // ids de organizations.tours, en orden
  reply_email?: string                    // a donde llega si el cliente contesta el correo
}

export interface FAQ {
  question: string
  answer: string
}

export type TourSource = 'manual' | 'url' | 'pdf' | 'photo' | 'learned'

// Tarifa estructurada. Lista dinamica: un tour tiene 0, 1 o varias (Local/Extranjero/Nino/Grupo).
// La IA solo carga las que existen en la fuente; no inventa tarifas ni convierte monedas.
export interface PriceTier {
  label?: string    // "Local", "Extranjero", "Nino", "Grupo", "Desde"... opcional
  amount: number
  currency: string  // codigo ISO: USD, CRC, PEN, MXN...
}

// Tour flexible: `prices` son las tarifas estructuradas (cada una en su moneda),
// e `info` queda como notas libres (que incluye, duracion, condiciones) SIN los precios.
export interface Tour {
  id: string
  name: string
  category?: string
  prices?: PriceTier[]
  info: string
  source?: TourSource
  confidence?: number  // 0..1 de la extraccion por IA. <0.6 => bandera de revision en la UI.
  // Ultima modificacion de este tour (la pone el server al guardar).
  updated_at?: string
  updated_by?: string
}

// Recogidas (flag `pickups`): hora de recogida por tour, salida y zona de
// hoteles. Una hora con place_id es la excepcion de ese hotel dentro de su zona.
export interface PickupZone {
  id: string
  name: string
  sort: number
}

export interface PickupPlace {
  id: string
  zone_id: string
  name: string
  aliases: string[]
}

export interface PickupTour {
  tour_id: string        // id del tour en organizations.tours
  departures: string[]   // nombre de cada salida: "Mañana", "Tarde", "8:00"...
  operator: string | null // operador externo que lo hace; null = tour propio
  sort: number
}

export interface PickupTime {
  tour_id: string
  departure: number      // indice en PickupTour.departures
  zone_id: string
  place_id: string | null
  pickup_time: string    // H:MM, o 'none' = no recoge (sin fila = sin cargar)
}

export interface PickupData {
  zones: PickupZone[]
  places: PickupPlace[]
  tours: PickupTour[]
  times: PickupTime[]
}

// Reserva (flag `bookings`): un tour reservado en un dia, creado desde un lead
// Reservado. departure y pickup_time son lo que confirmo el equipo.
export interface Booking {
  id: string
  org_id: string
  lead_id: string
  tour_id: string | null
  tour_name: string
  date: string           // YYYY-MM-DD
  departure: string | null
  pax: number | null
  place: string | null
  pickup_time: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

// Seccion titulada del contexto general del negocio (sobre nosotros, politicas,
// formas de pago, contacto, horarios, zonas, etc.). Flexible: la IA crea las que existan.
export interface BusinessSection {
  id: string
  title: string
  content: string
  source?: TourSource
  confidence?: number
}

export interface User {
  id: string
  org_id: string
  email: string
  full_name: string | null
  role: Role
  created_at: string
  updated_at: string
}

export interface Contact {
  id: string
  org_id: string
  phone: string
  name: string | null
  channel: string
  kind: ContactKind
  kind_locked: boolean          // lo eligio una persona: la IA no lo cambia
  custom_attributes: Record<string, unknown>
  last_seen_at: string | null
  created_at: string
  updated_at: string
}

export interface Conversation {
  id: string
  org_id: string
  contact_id: string
  status: ConversationStatus
  bot_active: boolean
  assigned_agent_id: string | null
  last_message_at: string | null
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  conversation_id: string
  role: MessageRole
  content: string
  from_bot: boolean
  channel: string
  media_url: string | null   // path en bucket chat-media, null si no hay media o expiró
  media_type: MediaType | null
  wa_message_id: string | null  // id de Meta (wamid) — dedupe de reintentos del webhook
  // Solo en mensajes que enviamos (agente/plantilla): lo actualiza el webhook.
  delivery_status?: DeliveryStatus | null
  delivery_error_code?: number | null
  // Quien lo envio (agente) y si fue plantilla; sin dato en mensajes viejos.
  sender_id?: string | null
  sender?: { full_name: string | null; email: string } | null
  // Quien estaba atendiendo con esa cuenta (flag attendants).
  attendant_id?: string | null
  attendant?: { name: string } | null
  template_name?: string | null
  // Reaccion de cada lado (flag messageReactions). null = sin reaccion.
  client_reaction?: string | null
  agent_reaction?: string | null
  // Pedido del catalogo (flag catalogOrders). null = no es un pedido.
  order_data?: OrderData | null
  created_at: string
}

// Nombre de alguien del equipo que atiende con la cuenta compartida (flag
// attendants). archived_at: el admin lo saco de la lista.
export interface Attendant {
  id: string
  name: string
}

export type DeliveryStatus = 'sent' | 'delivered' | 'read' | 'failed'

export type LeadIntent = 'browsing' | 'quoting' | 'ready'

// Campos de la ficha que llena la IA (en leads.metadata, salvo el tour que va
// en tour_interest). Un campo editado por un agente entra a locked_fields.
export interface LeadDetails {
  travel_date?: string | null
  group_size?: string | null
  quote?: string | null
  pickup?: string | null
  needs?: string | null
  language?: string | null
  // Datos para reservar que manda el cliente (flag leadContact).
  travel_time?: string | null
  full_name?: string | null
  email?: string | null
  country?: string | null
  // Solo en el chat web: el telefono o WhatsApp que escribio el cliente.
  phone?: string | null
}

// Por que parece que ya se vendio (flag bookingPrompt, lib/leads/bookingSignal.ts).
export type BookingSignal = 'said_paid' | 'receipt' | 'team_confirmed'

export interface LeadMetadata extends LeadDetails {
  booking_signal?: BookingSignal | null
  // Fecha del mensaje que lo prueba y del ultimo "Todavía no" del equipo.
  booking_signal_at?: string | null
  booking_dismissed_at?: string | null
}

export type LeadField = 'tour_interest' | keyof LeadDetails | 'summary' | 'next_step'

export interface Lead {
  id: string
  org_id: string
  contact_id: string
  conversation_id: string | null
  tour_interest: string | null
  status: LeadStatus
  metadata: LeadMetadata
  summary: string | null
  next_step: string | null
  intent: LeadIntent | null
  locked_fields: LeadField[]
  amount: number | null
  currency: string | null
  extracted_at: string | null
  closed_at: string | null
  created_at: string
  updated_at: string
}

export interface WhatsAppAccount {
  id: string
  org_id: string
  waba_id: string
  phone_number_id: string
  phone_number: string
  // Sin access_token: no se persiste. El runtime usa el System User token central
  // (META_SYSTEM_USER_TOKEN, ver lib/whatsapp/token.ts).
  status: OrgStatus
  connected_at: string | null
  created_at: string
  updated_at: string
}

export interface Subscription {
  id: string
  org_id: string
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  plan: PlanType
  status: SubscriptionStatus
  current_period_end: string | null
  created_at: string
  updated_at: string
}

// Respuesta de la RPC get_org_metrics (supabase/migrations/20260930010000_org_metrics.sql).
// Capa 1 de metricas: actividad del bot. Leads y revenue van en CODE-171/172.
// Ventanas moviles o un mes calendario ('month:2026-09', en la zona de la agencia).
export type MetricsPeriod = '7d' | '30d' | '90d' | `month:${string}`

// Metricas por agente (RPC get_team_metrics, solo admin y owner). Los
// minutos de respuesta cuentan solo dentro del horario de atencion.
export interface TeamMemberMetrics {
  id: string
  name: string
  // null = un nombre de la cuenta compartida (no tiene rol propio).
  role: Role | null
  // Solo por persona (flag attendantLock). unnamed = lo que salio de una cuenta
  // compartida sin decir quien.
  kind?: 'account' | 'attendant' | 'unnamed'
  // Cuenta compartida desde la que escribe (kind attendant).
  account?: string | null
  chats: number
  messages: number
  response_minutes: number | null
  response_samples: number
  unanswered: number
  // Sin estos tres en Starter (CODE-204): la DB no los manda.
  sales?: number
  sales_amount?: Record<string, number>
  leads?: number
  // Ultimo mensaje que mando (en cualquier momento); null = nunca.
  last_used: string | null
}

export interface TeamMetrics {
  members: TeamMemberMetrics[]
  // Lo que se contesto desde la app de WhatsApp: no se sabe quien (flag attendantLock).
  phone?: { chats: number; messages: number; last_used: string | null }
  team: {
    response_minutes: number | null
    response_samples: number
    // Conversaciones que esperaron mas de 1 h (en horario) en el periodo.
    long_waits: number
    // Traspasos del bot al equipo en el periodo y cuantos nadie contesto.
    handoffs: number
    handoffs_unanswered: number
    // Sin estos en Starter (CODE-204).
    sales?: number
    sales_amount?: Record<string, number>
    // Ventas sin quien las marco ni agente asignado (las de antes de closed_by).
    unassigned_sales?: number
  }
}

// Vista Negocio de Metricas (RPC get_business_metrics, admin y owner).
// Ventas y montos = leads marcados Reservado por el equipo.
export interface SalesSummary {
  count: number
  amount: Record<string, number>
}

export interface BusinessMetrics {
  sales: SalesSummary
  sales_prev: SalesSummary
  leads: number
  leads_prev: number
  funnel: Record<LeadStatus, number>
  top_tours: { name: string; leads: number; sales: number }[]
  waiting_count: number
  waiting: { conversation_id: string; name: string; since: string | null; assignee: string | null }[]
}

export interface OrgMetrics {
  timezone: string
  active_conversations: number
  active_conversations_prev: number
  new_contacts: number
  new_contacts_prev: number
  messages: { client: number; bot: number; agent: number }
  handoffs: number
  // Clientes que el bot paso a un humano (conversation_events, desde 2026-09-30).
  handoff_events: number
  // Mediana de cuanto tardo el equipo en tomar un cliente que paso el bot.
  pickup: { median_seconds: number | null; samples: number }
  after_hours: {
    conversations: number
    messages: number
    evening: number
    night: number
    weekend: number
  }
  response_time: { median_seconds: number | null; samples: number }
  daily: { date: string; conversations: number }[]
}

// Respuesta de la RPC get_org_monthly_usage (CODE-173): mensajes de servicio
// enviados este mes, para el tier gratis de Meta.
export interface MonthlyUsage {
  period_start: string
  sent: number
}

// Historial de mensajes enviados por mes (get_org_monthly_usage_history).
export interface MonthlyUsagePoint {
  month: string // 'YYYY-MM'
  sent: number
}

// Miembro del equipo tal como lo devuelve GET /api/agents.
export interface TeamMember {
  id: string
  email: string
  full_name: string | null
  role: Role
  status: 'active' | 'pending'
  invited_at: string | null
  last_sign_in_at: string | null
  is_self: boolean
  notify_scope: NotifyScope
  notify_sound: boolean
  // La usan varias personas (flag attendantLock).
  is_shared?: boolean
}

// Que avisos de "cliente necesita atencion" recibe cada persona (CODE-195).
export type NotifyScope = 'all' | 'mine'

// Quien atiende una conversacion cuando el bot esta pausado.
export interface Assignee {
  id: string
  name: string
}

// Plantillas de WhatsApp (CODE-174). Fuente de verdad: Meta (Graph API).
export interface TemplateButton {
  type: 'QUICK_REPLY' | 'URL'
  text: string
  url?: string
}

export interface WhatsAppTemplate {
  id: string
  name: string
  status: 'APPROVED' | 'PENDING' | 'REJECTED' | 'PAUSED' | 'DISABLED' | string
  category: string
  language: string
  rejected_reason?: string
  header: string | null
  body: string
  footer: string | null
  buttons: TemplateButton[]
  variables: string[]
}
