import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import * as Sentry from '@sentry/nextjs'
import { z } from 'zod'
import { createLogger } from '@/lib/logger'
import { safeEqual } from '@/lib/security'
import { checkRateLimit } from '@/lib/ratelimit'
import { lookupOrgPickup } from '@/lib/pickups/orgLookup'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

const log = createLogger({ route: 'internal/pickups' })

const bodySchema = z.object({
  conversation_id: z.string().uuid(),
  tour: z.string().trim().max(200).nullish(),
  hotel: z.string().trim().max(200).nullish(),
})

// Tool `get_pickup_times` del bot (N8N): hora de recogida de un tour en el
// hotel del cliente, segun la tabla de Recogidas de la agencia. Sin tour ni
// hotel devuelve en que hoteles se recoge. La org sale de
// la conversacion, no del body: el bot no puede leer recogidas de otra agencia.
// Responde 200 con `status` + `instruction` aunque no encuentre nada, para que
// el modelo sepa que decir; 4xx/5xx solo para errores reales.
export async function POST(request: NextRequest) {
  const secret = process.env.N8N_INTERNAL_SECRET
  if (!secret) {
    log.error('N8N_INTERNAL_SECRET not configured')
    Sentry.captureMessage('N8N_INTERNAL_SECRET missing', {
      level: 'fatal',
      tags: { route: 'internal/pickups' },
    })
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 })
  }

  const auth = request.headers.get('authorization')
  if (!auth || !safeEqual(auth, `Bearer ${secret}`)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!(await checkRateLimit('internal', 'pickups'))) {
    return NextResponse.json({ error: 'Rate limited' }, { status: 429 })
  }

  let parsed: z.infer<typeof bodySchema>
  try {
    const result = bodySchema.safeParse(await request.json())
    if (!result.success) {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
    }
    parsed = result.data
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  try {
    const supabase = getServiceClient()

    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .select('org_id')
      .eq('id', parsed.conversation_id)
      .maybeSingle()

    if (convError) throw convError
    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
    }
    const orgId = conversation.org_id

    const result = await lookupOrgPickup(supabase, orgId, parsed.tour, parsed.hotel)

    log.info('pickup lookup', {
      org_id: orgId,
      conversation_id: parsed.conversation_id,
      status: result.status,
    })

    return NextResponse.json(result)
  } catch (error) {
    log.error('pickup lookup failed', { error, conversation_id: parsed.conversation_id })
    Sentry.captureException(error, { tags: { route: 'internal/pickups' } })
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
