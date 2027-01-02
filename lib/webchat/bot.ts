import 'server-only'
import OpenAI from 'openai'
import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import type { Logger } from '@/lib/logger'
import { handOffToTeam } from '@/lib/bot/handOff'
import { customerLang, detectLanguage, languageHint, languageOrder, type Lang } from '@/lib/bot/language'
import { pendingFromCustomer, teamChatNote, type PendingMessage } from '@/lib/bot/pending'
import { promisesTeam } from '@/lib/bot/promisesTeam'
import { loadSystemPrompt } from '@/lib/bot/promptContext'
import { sanitizeReply } from '@/lib/bot/sanitizeReply'
import { PICKUPS_TOOL, TRANSFER_TOOL } from '@/lib/bot/tools'
import { refreshLead } from '@/lib/leads/sync'
import { lookupOrgPickup } from '@/lib/pickups/orgLookup'
import { WEB_TEXTS } from './texts'
import { asksContact, givesContact, needsContact, WEB_BOT_REPLIES_PER_DAY, WEB_CHANNEL, type WebLang } from './config'

// El bot de la agencia en su pagina. Mismo prompt, modelo y herramientas que en
// WhatsApp, pero sin n8n: ese flujo manda la respuesta por Meta y junta
// mensajes 15 s, y aca el visitante esta mirando la pantalla.

// El del nodo "OpenAI Chat Model" de n8n/workflows/prod.json.
const MODEL = process.env.WEB_CHAT_MODEL || 'gpt-5.4-mini'
const MAX_STEPS = 5
const HISTORY = 30

let client: OpenAI | null = null
function openai(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY no está configurada')
  client ??= new OpenAI({ apiKey, timeout: 25_000, maxRetries: 1 })
  return client
}

// Va despues de las reglas de WhatsApp (lib/bot/limits.ts) y cambia dos: aca no
// hay un telefono para contestarle despues, asi que el correo hay que pedirlo.
// El ejemplo va en el idioma de la respuesta: el modelo lo copia tal cual.
const webNote = (lang: WebLang) =>
  `## ESTE CHAT ES EN LA PAGINA WEB DE LA AGENCIA\n` +
  `El cliente no te escribe por WhatsApp: escribe en el chat de la pagina web de la agencia, que ya lo saludo. No saludes de nuevo ni digas que esto es WhatsApp.\n` +
  `No tienes su telefono ni su correo. Si cierra la pagina, el equipo solo puede contestarle si dejo un correo o un WhatsApp. Por eso, aqui cambia como lo pasas con el equipo:\n` +
  `- Cuando haya que pasarlo con el equipo y todavia no dio su correo ni su WhatsApp, NO uses transfer_to_human todavia: pidele en una frase corta su nombre y su correo (o su WhatsApp, si prefiere) para que el equipo le conteste. ` +
  `Ejemplo: "${ASK_CONTACT[lang]}"\n` +
  `- En cuanto los de, usa transfer_to_human. Si no quiere darlos, responde otra cosa o ya se los pediste una vez, usa transfer_to_human igual: no insistas.\n` +
  `- Si ya los dio en esta conversacion, no los pidas otra vez: usa transfer_to_human.\n` +
  `- Fuera de eso no le pidas correo ni telefono, salvo que esten en DATOS PARA RESERVAR.\n` +
  `Esto manda sobre "No pidas correo" y sobre pasarlo en ese mismo mensaje.`

// La regla de arriba sola no alcanza: las de pasar con el equipo traen la frase
// lista ("ya te paso con alguien del equipo para...") y el modelo la copiaba sin
// pedir nada (visto en la cuenta de prueba el 1/1). Por eso el traspaso se frena
// aca hasta pedirlo, y si aun asi no lo pide va ASK_CONTACT.
const CONTACT_FIRST =
  `Todavia NO se paso con el equipo: el cliente no dejo correo ni WhatsApp y, si cierra la pagina, nadie le puede contestar. ` +
  `Escribele ahora, en su idioma, un mensaje corto que le diga que lo pasas con el equipo y le pregunte su nombre y su correo (o su WhatsApp) para que le contesten. ` +
  `Si quiere reservar y hay DATOS PARA RESERVAR, mandale esa lista en su lugar. No digas que ya lo pasaste.`

const ASK_CONTACT: Record<WebLang, string> = {
  es: 'Claro, te paso con el equipo para eso. ¿Me dejas tu nombre y tu correo, o tu WhatsApp, para que te contesten?',
  en: "I'll pass this on to our team. Could you leave your name and email, or your WhatsApp, so they can reply?",
}

const FALLBACK: Record<WebLang, string> = {
  es: 'Gracias por escribirnos. Ya le paso tu consulta a alguien del equipo. ¿Me dejas tu nombre y tu correo, o tu WhatsApp, para que te contesten?',
  en: "Thanks for your message! I'm passing your question to someone on our team. Could you leave your name and email, or your WhatsApp, so they can reply?",
}

interface Chat {
  orgId: string
  conversationId: string
  contactId: string
  lang: WebLang
}

// conversationId null: una prueba desde Configuracion, no hay nada guardado.
interface AskChat {
  orgId: string
  conversationId: string | null
}

interface ReplyLang {
  // El de los textos fijos, que solo estan en dos idiomas.
  lang: WebLang
  // El que tiene que usar el bot; null si no se sabe seguro.
  exact: Lang | null
  // Lo que se le dice al modelo.
  note: string
}

interface Turn {
  id: string
  role: string
  content: string
  created_at: string
}

async function recentMessages(service: SupabaseClient, conversationId: string): Promise<Turn[]> {
  const { data, error } = await service
    .from('messages')
    .select('id, role, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(HISTORY)
  if (error) throw new Error(`web chat history failed: ${error.message}`)
  return data ?? []
}

// Cuenta en la base y no en Redis: tiene que valer aunque falte Upstash. Si la
// cuenta falla, contesta igual.
async function dailyLimitReached(service: SupabaseClient, chat: Chat, log: Logger): Promise<boolean> {
  const { count, error } = await service
    .from('messages')
    .select('id, conversations!inner(org_id)', { count: 'exact', head: true })
    .eq('conversations.org_id', chat.orgId)
    .eq('channel', WEB_CHANNEL)
    .eq('role', 'assistant')
    .gte('created_at', new Date(Date.now() - 86_400_000).toISOString())
  if (error) log.warn('web chat daily limit check failed', { error, org_id: chat.orgId })
  return (count ?? 0) >= WEB_BOT_REPLIES_PER_DAY
}

// Responde lo que el visitante dejo pendiente. Si escribe otra cosa mientras el
// modelo piensa, esta respuesta se descarta y contesta la llamada de ese
// mensaje, con todo junto. Nunca lanza.
export async function answerWebChat(service: SupabaseClient, chat: Chat, log: Logger): Promise<void> {
  const bindings = { org_id: chat.orgId, conversation_id: chat.conversationId }
  try {
    const recent = await recentMessages(service, chat.conversationId)
    const pending = pendingFromCustomer(recent as PendingMessage[])
    if (pending.length === 0) return
    const newest = recent[0].id
    const content = joinPending(pending)
    const language = replyLang(recent, pending.length, chat.lang)
    const { lang } = language

    let reply: string | null = null
    let transfer = false
    try {
      if (await dailyLimitReached(service, chat, log)) throw new Error('web chat daily limit reached')
      ;({ reply, transfer } = await compose(service, chat, content, recent, language, log))
    } catch (error) {
      log.error('web bot failed', { error, ...bindings })
      Sentry.captureException(error, { tags: { route: 'webchat/bot', org_id: chat.orgId }, extra: bindings })
    }
    if (!reply) {
      reply = FALLBACK[lang]
      transfer = true
    }

    // Alguien la tomo, o el visitante siguio escribiendo.
    const [{ data: conv }, { data: last }] = await Promise.all([
      service.from('conversations').select('bot_active').eq('id', chat.conversationId).maybeSingle(),
      service
        .from('messages')
        .select('id')
        .eq('conversation_id', chat.conversationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ])
    if (!conv?.bot_active) return
    if (last?.id !== newest && !transfer) return

    const { error: insertError } = await service.from('messages').insert({
      conversation_id: chat.conversationId,
      role: 'assistant',
      content: reply,
      from_bot: true,
      channel: WEB_CHANNEL,
    })
    if (insertError) throw new Error(`web bot reply insert failed: ${insertError.message}`)
    await service.from('conversations').update({ last_message_at: new Date().toISOString() }).eq('id', chat.conversationId)

    if (goesToTeam(reply, transfer)) {
      const { error } = await handOffToTeam(
        service,
        { id: chat.conversationId, org_id: chat.orgId, contact_id: chat.contactId },
        log,
        'webchat/bot'
      )
      if (!error) return
    }
    await refreshLead(service, chat.conversationId)
  } catch (error) {
    // El cron de "sin respuesta" lo pasa al equipo a los 2 min.
    log.error('answerWebChat failed', { error, ...bindings })
    Sentry.captureException(error, { tags: { route: 'webchat/bot', org_id: chat.orgId }, extra: bindings })
  }
}

const joinPending = (pending: PendingMessage[]) => pending.map((m) => m.content).join('\n').slice(0, 8192)

// `recent`: del mas nuevo al mas viejo; los primeros `pending` son lo que hay que
// contestar.
function replyLang(recent: Turn[], pending: number, fallback: WebLang): ReplyLang {
  const { lang, sure } = customerLang(recent, pending, fallback, WEB_TEXTS)
  return { lang: lang === 'es' ? 'es' : 'en', exact: sure ? lang : null, note: sure ? languageOrder(lang) : languageHint(lang) }
}

// Mismo seguro que save-bot-reply: si prometio al equipo, se pasa. Menos cuando
// esta pidiendo el correo para pasarlo despues.
const goesToTeam = (reply: string, transfer: boolean) => transfer || (promisesTeam(reply) && !asksContact(reply))

// La prueba de Configuracion > Chat web: contesta igual que en la pagina, pero la
// charla vive en el navegador del admin. No guarda nada, no crea un lead ni avisa
// al equipo. `turns`: del mas viejo al mas nuevo. Lanza si la IA falla.
export async function testWebChat(
  service: SupabaseClient,
  input: { orgId: string; lang: WebLang; turns: { role: 'user' | 'assistant'; content: string }[] },
  log: Logger
): Promise<{ reply: string; team: boolean }> {
  const now = new Date().toISOString()
  const recent = input.turns
    .slice(-HISTORY)
    .reverse()
    .map((turn, i): Turn => ({ id: String(i), created_at: now, ...turn }))
  const pending = pendingFromCustomer(recent)
  const content = joinPending(pending)
  const language = replyLang(recent, pending.length, input.lang)
  const { reply, transfer } = await compose(service, { orgId: input.orgId, conversationId: null }, content, recent, language, log)
  return reply ? { reply, team: goesToTeam(reply, transfer) } : { reply: FALLBACK[language.lang], team: true }
}

// La respuesta del bot ya revisada. reply null: salio algo que no se puede mandar.
async function compose(
  service: SupabaseClient,
  chat: AskChat,
  content: string,
  recent: Turn[],
  language: ReplyLang,
  log: Logger
): Promise<{ reply: string | null; transfer: boolean }> {
  const { lang } = language
  const answer = await ask(service, chat, content, recent, language, log)
  let transfer = answer.transfer
  let reply = sanitizeReply(answer.text, lang === 'en')
  if (reply && needsContact(recent) && (transfer || promisesTeam(reply)) && !asksContact(reply)) {
    reply = ASK_CONTACT[lang]
    transfer = false
  }
  // Se le dijo que lo pasaban y dejo el dato: se pasa, lo llame el modelo o no.
  const before = recent.find((m) => m.role === 'assistant')?.content ?? ''
  if (givesContact(content) && asksContact(before) && promisesTeam(before)) transfer = true
  if (!reply) {
    log.warn('web bot reply blocked', { org_id: chat.orgId, conversation_id: chat.conversationId, raw: answer.text.slice(0, 300) })
  }
  return { reply, transfer }
}

async function ask(
  service: SupabaseClient,
  chat: AskChat,
  content: string,
  recent: Turn[],
  language: ReplyLang,
  log: Logger
): Promise<{ text: string; transfer: boolean }> {
  const { systemPrompt, pickupsPro } = await loadSystemPrompt(
    service,
    {
      orgId: chat.orgId,
      conversationId: chat.conversationId,
      contactName: null,
      content,
      chatNote: teamChatNote(recent as PendingMessage[]),
      channelNote: webNote(language.lang),
      languageNote: language.note,
      greeted: true,
    },
    log
  )
  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...[...recent].reverse().map((m): ChatCompletionMessageParam => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content,
    })),
  ]
  const tools: ChatCompletionTool[] = pickupsPro ? [TRANSFER_TOOL, PICKUPS_TOOL] : [TRANSFER_TOOL]

  let transfer = false
  // Una sola vez: si insiste, lo resuelve answerWebChat.
  let holdForContact = needsContact(recent)
  let rewritten = false
  for (let step = 0; step < MAX_STEPS; step++) {
    const res = await openai().chat.completions.create({ model: MODEL, messages, tools })
    const msg = res.choices[0]?.message
    if (!msg?.tool_calls?.length) {
      const text = msg?.content ?? ''
      // Prometio al equipo sin usar la herramienta y sin pedir el contacto.
      if (holdForContact && promisesTeam(text) && !asksContact(text)) {
        holdForContact = false
        messages.push({ role: 'assistant', content: text }, { role: 'system', content: `${CONTACT_FIRST}\n${language.note}` })
        continue
      }
      // Cambio de idioma (las reglas y sus ejemplos estan en español): que lo
      // escriba de nuevo, una vez.
      const wrote = detectLanguage(text)
      if (language.exact && wrote && wrote !== language.exact && !rewritten && step < MAX_STEPS - 1) {
        rewritten = true
        messages.push(
          { role: 'assistant', content: text },
          { role: 'system', content: `Ese mensaje no se envio: esta en otro idioma. Escribelo de nuevo, con lo mismo y sin comentar el cambio. ${language.note}` }
        )
        continue
      }
      return { text, transfer }
    }
    messages.push(msg)
    let held = false
    for (const call of msg.tool_calls) {
      let output: unknown = { ok: true, language: language.note }
      if (call.type === 'function' && call.function.name === TRANSFER_TOOL.function.name) {
        if (holdForContact) {
          output = { ok: false, instruction: `${CONTACT_FIRST}\n${language.note}` }
          held = true
        } else transfer = true
      } else if (call.type === 'function' && call.function.name === PICKUPS_TOOL.function.name) {
        const args = parseArgs(call.function.arguments)
        output = await lookupOrgPickup(service, chat.orgId, args.tour, args.hotel)
      } else {
        output = { error: 'unknown tool' }
      }
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(output) })
    }
    if (held) holdForContact = false
  }
  return { text: '', transfer }
}

function parseArgs(raw: string): { tour: string | null; hotel: string | null } {
  let args: Record<string, unknown> = {}
  try {
    args = JSON.parse(raw || '{}') as Record<string, unknown>
  } catch {
    // Argumentos mal armados: sin tour ni hotel devuelve la lista de hoteles.
  }
  const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : null)
  return { tour: text(args.tour), hotel: text(args.hotel) }
}
