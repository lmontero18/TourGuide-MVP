import { NextRequest, NextResponse, after } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import { createLogger } from '@/lib/logger'
import { safeEqual } from '@/lib/security'
import { checkRateLimit } from '@/lib/ratelimit'
import { refreshLead } from '@/lib/leads/sync'
import { promisesTeam } from '@/lib/bot/promisesTeam'
import { handOffToTeam } from '@/lib/bot/handOff'
import { markReadAfterReply } from '@/lib/whatsapp/readAfterReply'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

const log = createLogger({ route: 'internal/save-bot-reply' })

// N8N guarda la respuesta del bot. A diferencia del webhook de Meta, aqui un
// 4xx/5xx es util: el workflow de N8N puede reintentar o ramificar en fallo.
export async function POST(request: NextRequest) {
  // Sin secret configurado, el header literal "Bearer undefined" autenticaría
  // con la comparación por template string — fallar cerrado.
  const secret = process.env.N8N_INTERNAL_SECRET
  if (!secret) {
    log.error('N8N_INTERNAL_SECRET not configured')
    Sentry.captureMessage('N8N_INTERNAL_SECRET missing', {
      level: 'fatal',
      tags: { route: 'internal/save-bot-reply' },
    })
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 })
  }

  const auth = request.headers.get('authorization')
  if (!auth || !safeEqual(auth, `Bearer ${secret}`)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 429 sí sirve acá: el workflow de N8N puede reintentar o ramificar.
  if (!(await checkRateLimit('internal', 'save-bot-reply'))) {
    return NextResponse.json({ error: 'Rate limited' }, { status: 429 })
  }

  try {
    let body: { conversation_id?: string; content?: string; wa_message_id?: unknown }
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const { conversation_id, content } = body
    // wamid que devolvio Meta (nodo Send MSG). Opcional: sin el, el mensaje se
    // guarda igual, pero no se le puede reaccionar ni ver las reacciones.
    const wamid =
      typeof body.wa_message_id === 'string' && /^wamid\.\S{1,250}$/.test(body.wa_message_id) ? body.wa_message_id : null
    if (!conversation_id || !content) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    const supabase = getServiceClient()

    // Resuelve org_id: contexto para logs y validacion de que la conversacion
    // existe (antes se respondia ok:true aunque el insert fallara en silencio).
    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .select('org_id, contact_id, bot_active')
      .eq('id', conversation_id)
      .maybeSingle()

    if (convError) {
      log.error('conversation lookup failed', { error: convError, conversation_id })
      Sentry.captureException(new Error(`save-bot-reply lookup failed: ${convError.message}`), {
        tags: { route: 'internal/save-bot-reply' },
        extra: { conversation_id },
      })
      return NextResponse.json({ error: 'Lookup failed' }, { status: 500 })
    }
    if (!conversation) {
      log.warn('conversation not found', { conversation_id })
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
    }

    const orgLog = log.child({ org_id: conversation.org_id, conversation_id })

    const { error: insertError } = await supabase.from('messages').insert({
      conversation_id,
      role: 'assistant',
      content,
      from_bot: true,
      wa_message_id: wamid,
    })

    // Reintento de N8N: esta respuesta ya se guardo.
    if (insertError?.code === '23505' && wamid) return NextResponse.json({ ok: true, duplicate: true })

    if (insertError) {
      // Respuesta del bot perdida: el cliente final no la recibe en el
      // dashboard y nadie se entera — reportar y devolver 500 a N8N.
      orgLog.error('bot reply insert failed', { error: insertError })
      Sentry.captureException(new Error(`bot reply insert failed: ${insertError.message}`), {
        tags: { route: 'internal/save-bot-reply', org_id: conversation.org_id },
        extra: { code: insertError.code, conversation_id },
      })
      return NextResponse.json({ error: 'Insert failed' }, { status: 500 })
    }

    const { error: updateError } = await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', conversation_id)

    if (updateError) {
      // El mensaje ya quedo guardado — no fallar la request por el timestamp,
      // pero dejar rastro (afecta el orden de la lista de conversaciones).
      orgLog.warn('last_message_at update failed', { error: updateError })
    }

    // Seguro: el bot le dijo al cliente que el equipo lo atiende pero no uso
    // transfer_to_human (bot_active sigue en true). Sin esto nadie del equipo
    // se entera y el cliente queda esperando (Agencia Test 10/12). Se pasa
    // aca, con el mismo traspaso que la herramienta. Decision de Luis (10/12):
    // si se promete al equipo, siempre se pasa.
    if (conversation.bot_active && promisesTeam(content)) {
      orgLog.warn('bot promised the team without handoff, handing off', { content: content.slice(0, 200) })
      Sentry.captureMessage('bot promised the team without handoff', {
        level: 'warning',
        tags: { route: 'internal/save-bot-reply', org_id: conversation.org_id },
        extra: { conversation_id },
      })
      const { error: handOffError } = await handOffToTeam(
        supabase,
        { id: conversation_id, org_id: conversation.org_id, contact_id: conversation.contact_id },
        orgLog,
        'internal/save-bot-reply',
      )
      // El mensaje ya quedo guardado: no fallar la request (N8N reintentaria
      // y lo guardaria dos veces). handOffToTeam ya reporto a Sentry.
      if (!handOffError) return NextResponse.json({ ok: true, handed_off: true })
    }

    // Ficha del lead: se actualiza despues de responder a N8N.
    after(() => refreshLead(supabase, conversation_id))
    // El bot contesto y sigue a cargo: recien aca se marca leido en WhatsApp.
    if (conversation.bot_active && !promisesTeam(content)) {
      after(() => markReadAfterReply(supabase, conversation.org_id, conversation_id, orgLog))
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    log.error('unexpected failure', { error })
    Sentry.captureException(error, { tags: { route: 'internal/save-bot-reply' } })
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
