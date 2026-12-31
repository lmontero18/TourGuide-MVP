import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Logger } from '@/lib/logger'
import { echoContent, echoBodySchema, echoMedia } from './coexistence'

// Archivos del historial importado. En el historial cada foto, audio o documento
// llega como "[Archivo]" sin datos (media_placeholder); los de los ultimos 14
// dias llegan despues, de a uno, en otro webhook `history` con el id del archivo.
// Aca se completa el mensaje ya importado. Nunca crea mensajes ni llama al bot.
const PLACEHOLDER = '[Archivo]'
// El archivo puede llegar antes de que termine de guardarse su chat.
const RETRY_MS = 5_000

export async function applyHistoryMedia(service: SupabaseClient, orgId: string, rawItems: unknown[], log: Logger) {
  for (const raw of rawItems) {
    const parsed = echoBodySchema.safeParse(raw)
    if (!parsed.success) {
      log.warn('history media failed validation — skipped', { issues: parsed.error.issues })
      continue
    }
    const item = parsed.data
    try {
      const find = async () => {
        const { data, error } = await service
          .from('messages')
          .select('id, conversations!inner(org_id)')
          .eq('wa_message_id', item.id)
          .eq('conversations.org_id', orgId)
          .eq('imported', true)
          .eq('content', PLACEHOLDER)
          .maybeSingle()
        if (error) throw error
        return data
      }
      let message = await find()
      if (!message) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_MS))
        message = await find()
      }
      if (!message) {
        log.info('history media without its message — skipped', { wamid: item.id, type: item.type })
        continue
      }

      const media = await echoMedia(service, orgId, item, log)
      const { error } = await service
        .from('messages')
        .update({
          content: (media?.content ?? echoContent(item)).slice(0, 8192),
          media_url: media?.mediaPath ?? null,
          media_type: media?.mediaType ?? null,
        })
        .eq('id', message.id)
      if (error) throw error
    } catch (error) {
      log.error('history media failed', { error, wamid: item.id })
    }
  }
}
