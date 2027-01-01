import { NextRequest, NextResponse } from 'next/server'
import * as Sentry from '@sentry/nextjs'
import { createLogger } from '@/lib/logger'
import { createServiceClient } from '@/lib/supabase/server'
import { webChatOrg } from '@/lib/webchat/org'

const log = createLogger({ route: 'web-chat' })

// Lo lee public/chat.js desde la pagina de la agencia (otro dominio).
const CORS = { 'Access-Control-Allow-Origin': '*' }

// Como se ve el chat de esta agencia. 404 = no mostrar nada.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  try {
    const org = await webChatOrg(await createServiceClient(), slug)
    return NextResponse.json(org ? org.config : { error: 'not_found' }, {
      status: org ? 200 : 404,
      // Lo que la agencia cambia en Configuracion se ve en su pagina en un minuto.
      headers: { ...CORS, 'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=300' },
    })
  } catch (error) {
    log.error('web chat config failed', { error, slug })
    Sentry.captureException(error, { tags: { route: 'web-chat' } })
    return NextResponse.json({ error: 'failed' }, { status: 500, headers: CORS })
  }
}
