// Feature flags: se prueba en prod con las orgs del equipo antes de soltarlo.
// Un feature nuevo nace 'beta' (solo orgs con organizations.is_beta o con el
// feature en organizations.features). Para lanzarlo a todas las agencias se
// pasa a 'live'; cuando ya no hay vuelta atras se borra la entrada y el `if`.
// Las orgs se marcan con SQL (service role), un admin no puede auto-activarse.
// Ver docs/feature-flags.md.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { PlanType } from '@/types'

// 'off': apagado para todas las orgs, beta incluidas (algo a medio hacer que
// no se quiere ver ni en las orgs de prueba).
export type FeatureStage = 'off' | 'beta' | 'live'

export const FEATURES = {
  reactions: 'live', // CODE-193
  attachments: 'live', // CODE-194
  notifications: 'live', // CODE-195
  pickups: 'live', // Recogidas por zona y tour
  // Excel de recogidas con una columna por hora de salida ("Tour 08:00"): al
  // revisarlo se marcan varios tours en cada hora (lib/pickups/hours.ts).
  pickupsByHour: 'live',
  // Reservas por dia con hora de recogida. Apagado hasta retomarlo, tambien en
  // las orgs beta: sin menu, sin pantalla, sin API, sin seccion en la ficha.
  bookings: 'off',
  leadPanel: 'live', // Ficha del cliente siempre abierta a la derecha del chat
  inboxPreview: 'live', // Bandeja nueva, aviso "Que esta pasando" y modo oscuro
  // Pestaña Equipo en Metricas (por agente). Las ventas por persona son Pro
  // (CODE-204).
  teamMetrics: 'live',
  celebrations: 'live', // Confeti al marcar una venta como Reservado
  // Conversacion resuelta que se reabre: si una persona la atendio en las
  // ultimas 24 h vuelve a esa persona (con aviso), no al bot.
  stickyAgent: 'live',
  // Fotos que manda el agente: se achican en el navegador antes de subirlas.
  compressAgentPhotos: 'live',
  // Logo y nombre de la agencia arriba del menu; "Powered by Tourfy" abajo.
  orgBranding: 'live',
  // Planes Starter / Pro (CODE-201). Apagado: hasPlan() responde que si para
  // todo, nadie pierde nada hasta lanzarlo.
  plans: 'beta',
  // Contactos de negocio (agencias, proveedores, socios): la IA los detecta al
  // traspaso, el bot queda apagado para siempre con ellos, van a la pestaña
  // Negocios y no crean leads.
  businessContacts: 'live',
  // Coexistencia: el popup de conectar ofrece el numero de la app WhatsApp
  // Business y, al conectar, se importan los chats de los ultimos 6 meses
  // (webhook `history`, ver lib/whatsapp/history.ts). Meta lo deja pedir una
  // sola vez y en las 24 h siguientes a conectar.
  historyImport: 'live',
  // Configuracion > Horario: "El bot contesta solo fuera de horario". En
  // horario el chat queda esperando al equipo (pedido de Efrain's Nature Tours).
  afterHoursOnly: 'live',
  // Configuracion > Bot: saludo inicial que escribe la agencia y bienvenida a
  // clientes que vuelven despues de 30+ dias (lib/bot/greeting.ts).
  botGreeting: 'live',
  // Configuracion > Horario: un horario por cada dia de la semana en vez de
  // lunes-viernes y fin de semana (business_hours.days).
  hoursByDay: 'live',
  // Metricas con el diseño nuevo (propuesta del socio, dic 2026): embudo
  // centrado, tours con barra de reservas/consultas, tabla de equipo con
  // barra de vendido y la pestaña Bot reordenada.
  metricsV2: 'live',
  // "¿Sigue disponible?" con el tour en la lista: el bot da precio y pide fecha
  // y personas en vez de pasar al equipo (BOT_HANDOFF_AVAILABILITY en lib/bot/limits.ts).
  availabilityReply: 'beta',
  // Configuracion > Bot: "Hoteles y agencias que me mandan clientes". Con el
  // ajuste prendido, un hotel o agencia que reserva para sus huespedes cuenta
  // como cliente (bot y lead), no como negocio (pedido de Efrain's Nature Tours).
  // El ajuste sale apagado: cada agencia lo prende si le sirve.
  partnersAsCustomers: 'live',
  // Coexistencia: la bienvenida o el mensaje de ausencia que la app WhatsApp
  // Business manda sola no pausa el bot (lib/whatsapp/autoReply.ts). Visto en
  // Cocos Tours: el saludo de la app dejaba a los clientes nuevos sin bot.
  appAutoReplies: 'live',
  // Contacto que ya chateaba con la agencia desde el celular (historial
  // importado): la primera vez que escribe, la IA mira ese historial y si es
  // familia, amigo o proveedor lo marca como negocio y el bot no le contesta
  // (classifyKnownContact en lib/contacts/business.ts).
  knownContacts: 'live',
  // Audios en el chat: las notas de voz del cliente y las que la agencia manda
  // desde el celular se guardan en chat-media y se escuchan en el panel (antes
  // solo "[Audio]" o la transcripcion). Para dejar de depender de la app.
  chatAudio: 'live',
  // Quien esta atendiendo: varias agencias usan una sola cuenta para todo el
  // equipo. Al abrir el panel cada uno toca su nombre (se recuerda en ese
  // aparato) y sin nombre no se puede mandar un mensaje. Cada mensaje lleva
  // quien lo mando (messages.attendant_id). Ver lib/conversations/attendant.ts.
  attendants: 'live',
  // Obliga a decir quien atiende (necesita `attendants`): en las cuentas que el
  // admin marca como compartidas el campo para escribir sale bloqueado en cada
  // chat hasta tocar un nombre, y marcar una venta tambien lo pide. Metricas >
  // Equipo pasa a una fila por persona (get_team_metrics_by_person).
  attendantLock: 'live',
  // Al devolverle un chat, el bot contesta lo que el cliente dejo pendiente
  // (lib/bot/answerPending.ts). Antes solo contestaba el mensaje siguiente.
  answerOnReturn: 'live',
  // Stickers en el chat: los que llegan se ven solos (sin burbuja) y con
  // movimiento, y el equipo manda los suyos desde el panel: guardados de un chat
  // o subidos como imagen (tabla y bucket `stickers`).
  stickers: 'live',
  // Respuestas rapidas: textos listos del equipo que se agregan al mensaje
  // escribiendo "/" en el chat. Se editan en Plantillas, que con el flag tambien
  // ven los agentes (solo esa pestaña). Tabla quick_replies.
  quickReplies: 'live',
  // Menu del chat: "Marcar como no leido" (conversation_reads.marked_unread).
  markUnread: 'beta',
  // Configuracion > Bot: "Datos para reservar". El bot pide esos datos por el
  // chat y pasa con el equipo cuando estan completos (botLimitsWithForm).
  bookingForm: 'live',
  // Chat en pausa: si el cliente vuelve a escribir y hace 24 h que el equipo no
  // lo atiende, contesta el bot (lib/bot/resumeBot.ts).
  resumeBot: 'beta',
  // Ficha del cliente: nombre completo, correo, pais y hora del tour, que la IA
  // saca del chat cuando el cliente los manda (pedido de Arenal).
  leadContact: 'live',
  // Vista previa antes de mandar un archivo, como en WhatsApp (primera pagina
  // del PDF, foto en grande) y Word/Excel desde el panel (components/chat/FilePreview).
  filePreview: 'live',
  // Reaccionar a un mensaje desde el panel y ver las reacciones pegadas al
  // mensaje, como en WhatsApp (messages.client_reaction / agent_reaction). Sin
  // el flag, la del cliente sigue saliendo como "Reaccionó a un mensaje".
  messageReactions: 'beta',
  // Pedido del catalogo de WhatsApp como tarjeta: productos, cantidad, precio y
  // total (messages.order_data). El equipo dice una vez que tour es cada codigo.
  catalogOrders: 'live',
  // Chat web: el bot de la agencia dentro de su pagina, como un canal mas
  // ("Página web"). Solo Pro: preguntar con hasWebChat(), no con hasFeature().
  // Se configura en Configuracion > Chat web. Ver docs/web-chat.md.
  webChat: 'live',
  // "Marcar reservado" en el chat y el aviso "¿Ya reservó?" cuando el cliente
  // dice que pago, manda un comprobante o el equipo confirma
  // (lib/leads/bookingSignal.ts). Live de entrada, pedido de Luis (1/1/27).
  bookingPrompt: 'live',
  // Bandeja ordenada: el canal (WhatsApp / Página web) en un menu junto al
  // titulo, Por responder / Mías / Todas en una linea y buscar en todos los chats.
  tidyInbox: 'live',
  // Clientes: todos los contactos con chat (no solo los leads abiertos), con
  // busqueda, notas del equipo y sus viajes. Tabla contact_notes y RPC
  // search_customers(). Es Pro.
  customers: 'beta',
} as const satisfies Record<string, FeatureStage>

export type FeatureKey = keyof typeof FEATURES

export interface OrgFeatureFlags {
  is_beta: boolean
  features: string[]
  // organizations.plan. Hace falta para hasPlan(): sin el, con el flag
  // `plans` prendido la org cuenta como Starter.
  plan?: PlanType
}

export function hasFeature(org: OrgFeatureFlags | null | undefined, key: FeatureKey): boolean {
  const stage = FEATURES[key] as FeatureStage
  if (stage === 'live') return true
  if (stage === 'off' || !org) return false
  return org.is_beta || org.features.includes(key)
}

// Tours, preguntas, info del negocio y recogidas: solo el admin (CODE-200).
// Los agentes los ven en solo lectura. En la DB: can_edit_knowledge().
export function canEditKnowledge(role: string | null | undefined): boolean {
  return role === 'admin'
}

// Para webhook / crons con service client. Un feature 'live' no consulta la DB;
// si la consulta falla la org queda sin el feature (falla cerrado).
export async function orgHasFeature(supabase: SupabaseClient, orgId: string, key: FeatureKey): Promise<boolean> {
  const stage = FEATURES[key] as FeatureStage
  if (stage === 'live') return true
  if (stage === 'off') return false
  const { data } = await supabase.from('organizations').select('is_beta, features').eq('id', orgId).maybeSingle()
  return hasFeature(data as OrgFeatureFlags | null, key)
}

// ---------------------------------------------------------------------------
// Planes (CODE-201). Ver docs/plans.md.
//
// El plan sale de organizations.plan, la unica fuente de verdad para el acceso.
// subscriptions.plan es lo que se cobra y no decide nada en la app. El admin no
// puede cambiar su plan (sin grant de UPDATE en esa columna): solo SQL o el
// service role. El bot nunca pregunta el plan para decidir si responde.

const PLAN_RANK: Record<PlanType, number> = { starter: 0, pro: 1 }

// Lo que es solo Pro, en un solo lugar. Las pantallas y las API routes
// preguntan con hasProFeature(); el chequeo del servidor es el que vale.
export const PRO_FEATURES = [
  'leadsBoard', // Pantalla de Leads y ficha completa del cliente (CODE-203)
  'businessMetrics', // Ventas con Tourfy, por mes y por persona (CODE-204)
  'bookings', // Reservas del dia (CODE-205)
  'pickups', // Recogidas: tabla y hora que da el bot (CODE-205)
  'emailSummaries', // Resumen diario y mensual por correo (CODE-206)
  'branding', // Logo de la agencia en el panel (CODE-207)
  'csvExport', // Exportar a CSV
  'webChat', // Chat con el bot en la pagina de la agencia
  'customers', // Lista de clientes con notas y viajes
] as const

export type ProFeature = (typeof PRO_FEATURES)[number]

// ¿La org tiene al menos este plan? Con el flag `plans` apagado, siempre si.
export function hasPlan(org: OrgFeatureFlags | null | undefined, required: PlanType): boolean {
  if (!hasFeature(org, 'plans')) return true
  return PLAN_RANK[org?.plan ?? 'starter'] >= PLAN_RANK[required]
}

export function hasProFeature(org: OrgFeatureFlags | null | undefined, feature: ProFeature): boolean {
  return PRO_FEATURES.includes(feature) ? hasPlan(org, 'pro') : true
}

// Chat web: nace solo para Pro. Mira el plan de verdad y no hasPlan(), que con
// el flag `plans` en beta responde que si a todas las agencias.
export function hasWebChat(org: OrgFeatureFlags | null | undefined): boolean {
  return hasFeature(org, 'webChat') && org?.plan === 'pro'
}

// Para webhook / crons / API routes con service client. Si la consulta falla
// la org cuenta como Starter (falla cerrado), salvo con el flag apagado.
export async function orgHasPlan(supabase: SupabaseClient, orgId: string, required: PlanType): Promise<boolean> {
  const { data } = await supabase.from('organizations').select('is_beta, features, plan').eq('id', orgId).maybeSingle()
  return hasPlan(data as OrgFeatureFlags | null, required)
}
