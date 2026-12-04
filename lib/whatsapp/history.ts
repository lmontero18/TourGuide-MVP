import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Logger } from '@/lib/logger'
import { HISTORY_DECLINED_CODE, parseHistory, type ImportedThread } from './historyParse'

// Guarda el historial de chats del celular (webhook `history`, ver
// historyParse.ts). Mensajes y contactos nuevos quedan con imported = true
// (no cuentan en Metricas). Cada chat queda como una conversacion RESUELTA con el bot
// prendido: es pasado, no algo que el equipo tenga que atender. No llama al
// bot, no crea leads, no manda avisos ni toca last_seen_at. Si el cliente ya
// tiene una conversacion en Tourfy (escribio despues de conectar), los mensajes
// viejos entran ahi sin cambiarle el estado.
//
// Idempotente por wamid: Meta reintenta webhooks y el mismo mensaje puede
// llegar dos veces.
export async function applyHistory(
  service: SupabaseClient,
  orgId: string,
  rawItems: unknown[],
  log: Logger
) {
  const parsed = parseHistory(rawItems)

  if (parsed.errorCodes.includes(HISTORY_DECLINED_CODE)) {
    log.info('history sync declined by the business')
    return
  }
  if (parsed.errorCodes.length > 0) {
    log.warn('history sync returned errors', { codes: parsed.errorCodes })
  }

  let inserted = 0
  for (const thread of parsed.threads) {
    try {
      inserted += await importThread(service, orgId, thread, log)
    } catch (error) {
      log.error('history import: thread failed', { error, messages: thread.messages.length })
    }
  }

  log.info('history chunk applied', {
    chunks: parsed.chunks,
    threads: parsed.threads.length,
    inserted,
    skipped: parsed.skippedMessages,
  })
}

const BATCH = 500

async function importThread(
  service: SupabaseClient,
  orgId: string,
  thread: ImportedThread,
  log: Logger
): Promise<number> {
  const first = thread.messages[0].createdAt
  const last = thread.messages[thread.messages.length - 1].createdAt

  // Contacto nuevo creado por la importacion: imported = true, asi no cuenta
  // como contacto nuevo en Metricas. Si ya existia (escribio despues de
  // conectar) no se toca: ignoreDuplicates no lo pisa.
  await service
    .from('contacts')
    .upsert({ org_id: orgId, phone: thread.phone, imported: true }, { onConflict: 'org_id,phone', ignoreDuplicates: true })
  const { data: contact, error: contactError } = await service
    .from('contacts')
    .select('id')
    .eq('org_id', orgId)
    .eq('phone', thread.phone)
    .single()
  if (contactError || !contact) throw contactError ?? new Error('contact lookup returned nothing')

  const { data: existing } = await service
    .from('conversations')
    .select('id, last_message_at')
    .eq('org_id', orgId)
    .eq('contact_id', contact.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  let conversationId: string
  if (existing) {
    conversationId = existing.id
    // Solo mover last_message_at si el historial es mas nuevo (raro: llega
    // justo despues de conectar). Estado y bot quedan como estan.
    if (!existing.last_message_at || existing.last_message_at < last) {
      await service.from('conversations').update({ last_message_at: last }).eq('id', existing.id)
    }
  } else {
    const { data: created, error } = await service
      .from('conversations')
      .insert({
        org_id: orgId,
        contact_id: contact.id,
        status: 'resolved',
        bot_active: true,
        last_message_at: last,
        created_at: first,
      })
      .select('id')
      .single()
    if (error || !created) throw error ?? new Error('conversation insert returned nothing')
    conversationId = created.id
  }

  let inserted = 0
  for (let i = 0; i < thread.messages.length; i += BATCH) {
    const batch = thread.messages.slice(i, i + BATCH)
    const { data: dupes, error: dupeError } = await service
      .from('messages')
      .select('wa_message_id')
      .in('wa_message_id', batch.map((m) => m.wamid))
    if (dupeError) throw dupeError
    const seen = new Set((dupes ?? []).map((d) => d.wa_message_id as string))

    const rows = batch
      .filter((m) => !seen.has(m.wamid))
      .map((m) => ({
        conversation_id: conversationId,
        role: m.role,
        content: m.content,
        from_bot: false,
        wa_message_id: m.wamid,
        created_at: m.createdAt,
        // Fuera de las metricas (get_org_metrics / get_team_metrics).
        imported: true,
      }))
    if (rows.length === 0) continue

    const { error } = await service.from('messages').insert(rows)
    if (!error) {
      inserted += rows.length
      continue
    }
    // 23505: un reintento de Meta inserto alguno al mismo tiempo. El insert en
    // lote falla entero, asi que se reintenta de a uno saltando los repetidos.
    if (error.code !== '23505') throw error
    for (const row of rows) {
      const { error: rowError } = await service.from('messages').insert(row)
      if (!rowError) inserted++
      else if (rowError.code !== '23505') log.warn('history import: message insert failed', { error: rowError })
    }
  }
  return inserted
}
