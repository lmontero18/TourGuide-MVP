import { NextRequest, NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import * as Sentry from '@sentry/nextjs'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { createLogger } from '@/lib/logger'
import { hasWebChat, type OrgFeatureFlags } from '@/lib/features'
import { checkRateLimit } from '@/lib/ratelimit'
import { testWebChat } from '@/lib/webchat/bot'
import { WEB_MESSAGE_MAX } from '@/lib/webchat/config'

export const maxDuration = 60

const log = createLogger({ route: 'web-chat-test' })

const schema = z.object({
  lang: z.enum(['es', 'en']),
  turns: z
    .array(
      z.discriminatedUnion('role', [
        z.object({ role: z.literal('user'), content: z.string().trim().min(1).max(WEB_MESSAGE_MAX) }),
        z.object({ role: z.literal('assistant'), content: z.string().trim().min(1).max(8192) }),
      ])
    )
    .min(1)
    .max(30)
    .refine((turns) => turns.at(-1)?.role === 'user'),
})

// Probar el bot del chat web desde Configuracion. Solo admins. No guarda nada:
// la charla viene entera en cada pedido. Ver docs/web-chat.md.
export async function POST(request: NextRequest) {
  const t = await getTranslations('apiErrors')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: t('unauthorized') }, { status: 401 })
  const { data: profile } = await supabase
    .from('users')
    .select('org_id, role, organizations(plan, is_beta, features)')
    .eq('id', user.id)
    .maybeSingle()
  if (!profile?.org_id || profile.role !== 'admin') return NextResponse.json({ error: t('adminOnly') }, { status: 403 })
  if (!hasWebChat(profile.organizations as unknown as OrgFeatureFlags | null)) {
    return NextResponse.json({ error: t('proOnly') }, { status: 403 })
  }

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: t('invalidInput') }, { status: 400 })
  if (!(await checkRateLimit('webChatTest', profile.org_id))) {
    return NextResponse.json({ error: t('botTestLimited') }, { status: 429 })
  }

  const orgLog = log.child({ org_id: profile.org_id })
  try {
    const service = await createServiceClient()
    return NextResponse.json(await testWebChat(service, { orgId: profile.org_id, ...parsed.data }, orgLog))
  } catch (error) {
    orgLog.error('web chat test failed', { error })
    Sentry.captureException(error, { tags: { route: 'web-chat-test', org_id: profile.org_id } })
    return NextResponse.json({ error: t('botTestFailed') }, { status: 502 })
  }
}
