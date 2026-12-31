import { NextRequest, NextResponse, after } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { getOrgFeatureFlags } from '@/lib/supabase/queries/organizations'
import { hasFeature } from '@/lib/features'
import { sendStickerMessage } from '@/lib/whatsapp/client'
import { STICKER_CONTENT } from '@/lib/whatsapp/placeholders'
import { getAgentOrg, prepareAgentSend, sendErrorResponse } from '@/lib/conversations/agentSend'
import { STICKERS_BUCKET } from '@/lib/stickers'
import { refreshLead } from '@/lib/leads/sync'
import { createLogger } from '@/lib/logger'
import { trackUsage } from '@/lib/usage/server'

const log = createLogger({ route: 'conversations/[id]/sticker' })

// Meta descarga el archivo desde esta URL al recibir el envio.
const LINK_TTL_SECONDS = 10 * 60

const bodySchema = z.object({
  stickerId: z.string().uuid(),
  // Quien esta atendiendo (flag attendants): lo chequea prepareAgentSend.
  attendantId: z.string().uuid().nullish(),
})

// Manda un sticker guardado de la agencia (flag stickers). Mismos chequeos que
// un texto o un archivo.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const t = await getTranslations('apiErrors')

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: t('invalidInput') }, { status: 400 })

  // Flag y sticker antes de prepareAgentSend: ese paso toma la conversacion.
  const userClient = await createClient()
  const agent = await getAgentOrg(userClient)
  if (!agent) return NextResponse.json({ error: t('unauthorized') }, { status: 401 })
  if (!hasFeature(await getOrgFeatureFlags(agent.orgId), 'stickers')) {
    return NextResponse.json({ error: t('forbidden') }, { status: 403 })
  }
  const { data: sticker } = await userClient
    .from('stickers')
    .select('path')
    .eq('id', parsed.data.stickerId)
    .eq('org_id', agent.orgId)
    .maybeSingle()
  // Otra persona del equipo lo quito.
  if (!sticker) return NextResponse.json({ error: t('stickerGone'), code: 'sticker_gone' }, { status: 404 })

  const prep = await prepareAgentSend(id, t, parsed.data.attendantId)
  if (!prep.ok) return prep.response
  const { supabase, userId, orgId, conversationId, to, phoneNumberId, token, attendantId } = prep.ctx

  // Copia en chat-media: el mensaje se sigue viendo aunque quiten el sticker, y
  // se limpia a los 90 dias como el resto de los archivos del chat.
  const service = await createServiceClient()
  const path = `${orgId}/${conversationId}/out-${crypto.randomUUID()}.webp`
  const { error: copyError } = await service.storage
    .from(STICKERS_BUCKET)
    .copy(sticker.path, path, { destinationBucket: 'chat-media' })
  const { data: link } = copyError
    ? { data: null }
    : await service.storage.from('chat-media').createSignedUrl(path, LINK_TTL_SECONDS)
  if (!link) {
    log.error('sticker copy failed', { error: copyError, org_id: orgId })
    return NextResponse.json({ error: t('uploadFailed') }, { status: 500 })
  }

  let wamid: string | null = null
  try {
    const sent = await sendStickerMessage(phoneNumberId, token, to, link.signedUrl)
    wamid = sent.messages?.[0]?.id ?? null
  } catch (err) {
    return sendErrorResponse(err, orgId, t, log)
  }

  const { data: message, error: insertError } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      role: 'agent',
      content: STICKER_CONTENT,
      from_bot: false,
      media_url: path,
      media_type: 'sticker',
      wa_message_id: wamid,
      delivery_status: wamid ? 'sent' : null,
      sender_id: userId,
      attendant_id: attendantId,
    })
    .select('id, media_url')
    .single()
  if (insertError || !message) {
    log.error('outbound sticker insert failed', { error: insertError, org_id: orgId })
    return NextResponse.json({ error: t('messageNotSaved') }, { status: 500 })
  }

  await supabase
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conversationId)

  after(async () => refreshLead(await createServiceClient(), conversationId))

  trackUsage({ orgId, userId, event: 'message_sent', props: { kind: 'sticker' }, userAgent: request.headers.get('user-agent') })
  return NextResponse.json({ success: true, message })
}
