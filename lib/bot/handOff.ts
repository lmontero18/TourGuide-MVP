import { after } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import type { Logger } from '@/lib/logger'
import { refreshLead } from '@/lib/leads/sync'
import { classifyOnHandoff } from '@/lib/contacts/business'

interface Conv {
  id: string
  org_id: string
  contact_id: string
}

// Pasa la conversacion al equipo: el bot deja de responder y queda "esperando
// agente". La usan transfer_to_human (internal/bot-control) y el seguro de
// save-bot-reply cuando el bot prometio al equipo sin pasarla.
export async function handOffToTeam(
  supabase: SupabaseClient,
  conv: Conv,
  log: Logger,
  route: string,
): Promise<{ error: string | null }> {
  const { error: updateError } = await supabase
    .from('conversations')
    // pending = "esperando agente": el bot pidio un humano y nadie la tomo
    // todavia (CODE-162). Sin agente asignado hasta que alguien la tome.
    .update({ bot_active: false, status: 'pending', assigned_agent_id: null })
    .eq('id', conv.id)

  if (updateError) {
    // Si esto falla el bot sigue respondiendo cuando se pidio handoff a
    // humano — el cliente recibe respuestas de bot que nadie pidio.
    log.error('bot deactivate failed', { error: updateError, org_id: conv.org_id, conversation_id: conv.id })
    Sentry.captureException(new Error(`bot deactivate failed: ${updateError.message}`), {
      tags: { route, org_id: conv.org_id },
      extra: { code: updateError.code, conversation_id: conv.id },
    })
    return { error: updateError.message }
  }

  // Traspaso a un agente. Primero: ¿es un negocio (agencia, proveedor)?
  // Entonces el bot queda apagado con ese contacto y no lleva ficha (flag
  // businessContacts). Si es un cliente, la ficha se actualiza ya (sin
  // throttle) para que el agente reciba el resumen y el proximo paso.
  after(async () => {
    const business = await classifyOnHandoff(supabase, conv).catch((error) => {
      log.error('contact classify failed', { error, org_id: conv.org_id, conversation_id: conv.id })
      Sentry.captureException(error, { tags: { route, org_id: conv.org_id } })
      return false
    })
    if (!business) await refreshLead(supabase, conv.id, { force: true })
  })

  return { error: null }
}
