import { NextRequest, NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { getOrgFeatureFlags } from '@/lib/supabase/queries/organizations'
import { hasFeature } from '@/lib/features'
import { getAgentOrg } from '@/lib/conversations/agentSend'
import { MAX_PRODUCT_NAME, orderCodes, type OrderData } from '@/lib/whatsapp/order'
import { saveProductName } from '@/lib/whatsapp/catalogProducts'
import { createLogger } from '@/lib/logger'

const log = createLogger({ route: 'conversations/[id]/order-product' })

const bodySchema = z.object({
  messageId: z.string().uuid(),
  code: z.string().min(1).max(256),
  // Una sola linea: va al texto que lee el bot.
  name: z.string().transform((s) => s.replace(/\s+/g, ' ').trim()).pipe(z.string().min(1).max(MAX_PRODUCT_NAME)),
})

// Dice que tour es un producto del catalogo (flag catalogOrders). Vale para toda
// la agencia. No le manda nada al cliente.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const t = await getTranslations('apiErrors')

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: t('invalidInput') }, { status: 400 })
  const { messageId, code, name } = parsed.data

  const supabase = await createClient()
  const agent = await getAgentOrg(supabase)
  if (!agent) return NextResponse.json({ error: t('unauthorized') }, { status: 401 })
  if (!hasFeature(await getOrgFeatureFlags(agent.orgId), 'catalogOrders')) {
    return NextResponse.json({ error: t('forbidden') }, { status: 403 })
  }

  // RLS: solo mensajes de su agencia. El codigo tiene que venir en ese pedido.
  const { data: message } = await supabase
    .from('messages')
    .select('order_data')
    .eq('id', messageId)
    .eq('conversation_id', id)
    .maybeSingle()
  const order = message?.order_data as unknown as OrderData | null | undefined
  if (!order || !orderCodes(order).includes(code)) {
    return NextResponse.json({ error: t('invalidInput') }, { status: 400 })
  }

  try {
    await saveProductName(await createServiceClient(), agent.orgId, code, name)
  } catch (error) {
    log.error('catalog product name failed', { error, org_id: agent.orgId })
    return NextResponse.json({ error: t('productNotSaved') }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
