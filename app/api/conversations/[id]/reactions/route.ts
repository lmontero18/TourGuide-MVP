import { NextRequest, NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { getOrgFeatureFlags } from '@/lib/supabase/queries/organizations'
import { hasFeature } from '@/lib/features'
import { sendReactionMessage } from '@/lib/whatsapp/client'
import { getAgentOrg, prepareAgentSend, sendErrorResponse } from '@/lib/conversations/agentSend'
import { isEmoji, isReactable } from '@/lib/reactions'
import { createLogger } from '@/lib/logger'
import { trackUsage } from '@/lib/usage/server'

const log = createLogger({ route: 'conversations/[id]/reactions' })

const bodySchema = z.object({
  messageId: z.string().uuid(),
  // null = quitar la reaccion.
  emoji: z.string().max(64).refine(isEmoji).nullable(),
  // Quien esta atendiendo (flag attendants): lo chequea prepareAgentSend.
  attendantId: z.string().uuid().nullish(),
})

// Reacciona a un mensaje del chat (flag messageReactions). Mismos chequeos que
// mandar un texto: WhatsApp la trata como un mensaje mas.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const t = await getTranslations('apiErrors')

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: t('invalidInput') }, { status: 400 })
  const { messageId, emoji, attendantId } = parsed.data

  // Flag y mensaje antes de prepareAgentSend: ese paso toma la conversacion.
  const userClient = await createClient()
  const agent = await getAgentOrg(userClient)
  if (!agent) return NextResponse.json({ error: t('unauthorized') }, { status: 401 })
  if (!hasFeature(await getOrgFeatureFlags(agent.orgId), 'messageReactions')) {
    return NextResponse.json({ error: t('forbidden') }, { status: 403 })
  }
  // RLS: solo mensajes de su agencia.
  const { data: message } = await userClient
    .from('messages')
    .select('id, wa_message_id, created_at, delivery_status')
    .eq('id', messageId)
    .eq('conversation_id', id)
    .maybeSingle()
  if (!message?.wa_message_id || !isReactable(message)) {
    return NextResponse.json({ error: t('notReactable') }, { status: 400 })
  }

  const prep = await prepareAgentSend(id, t, attendantId)
  if (!prep.ok) return prep.response
  const { userId, orgId, to, phoneNumberId, token } = prep.ctx

  try {
    await sendReactionMessage(phoneNumberId, token, to, message.wa_message_id, emoji ?? '')
  } catch (err) {
    return sendErrorResponse(err, orgId, t, log)
  }

  // Service role: el equipo no tiene UPDATE sobre messages.
  const { error } = await (await createServiceClient())
    .from('messages')
    .update({ agent_reaction: emoji })
    .eq('id', message.id)
  if (error) {
    log.error('reaction save failed', { error, org_id: orgId })
    return NextResponse.json({ error: t('messageNotSaved') }, { status: 500 })
  }

  if (emoji) {
    trackUsage({ orgId, userId, event: 'message_sent', props: { kind: 'reaction' }, userAgent: request.headers.get('user-agent') })
  }
  return NextResponse.json({ success: true })
}
