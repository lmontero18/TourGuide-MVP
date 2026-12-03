import { NextRequest, NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { registerPhoneNumber, requestSmbAppDataSync } from '@/lib/whatsapp/client'
import { createLogger } from '@/lib/logger'
import { orgHasFeature } from '@/lib/features'

const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0'

const baseLog = createLogger({ route: 'whatsapp/connect' })

const connectSchema = z.object({
  code: z.string().min(1),
  waba_id: z.string().min(1),
  // En coexistencia el evento de Meta puede venir solo con waba_id: se busca
  // el numero del WABA abajo.
  phone_number_id: z.string().min(1).optional(),
  phone_number: z.string().optional(),
  // 'business_app' = coexistencia: el numero sigue en la app WhatsApp Business
  // del celular (evento FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING). CODE-190.
  onboarding: z.enum(['cloud_api', 'business_app']).default('cloud_api'),
})

export async function POST(request: NextRequest) {
  const t = await getTranslations('apiErrors')
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: t('unauthorized') }, { status: 401 })
  }

  const { data: userData } = await supabase
    .from('users')
    .select('org_id, role')
    .eq('id', user.id)
    .single()

  if (!userData || userData.role !== 'admin') {
    return NextResponse.json({ error: t('adminOnly') }, { status: 403 })
  }

  // org_id como binding fijo: CLAUDE.md pide org_id en los bindings del logger.
  const log = baseLog.child({ org_id: userData.org_id })

  const parsed = connectSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: t('invalidInput') }, { status: 400 })
  }

  const { code, waba_id, onboarding } = parsed.data
  const isBusinessApp = onboarding === 'business_app'

  try {
    // 1. Exchange code for a business integration system user access token.
    //
    // El client_secret va en el body, no en el query string: las URLs quedan en
    // los logs de proxies, CDNs y del edge de Vercel; los bodies de POST no.
    const appId = process.env.META_APP_ID
    const appSecret = process.env.META_APP_SECRET
    if (!appId || !appSecret) {
      log.error('META_APP_ID/META_APP_SECRET not configured')
      return NextResponse.json({ error: t('serverMisconfigured') }, { status: 500 })
    }

    const tokenRes = await fetch(`${GRAPH_API_BASE}/oauth/access_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: appId,
        client_secret: appSecret,
        code,
      }),
    })
    if (!tokenRes.ok) {
      // La respuesta cruda de Meta se loguea, no se devuelve al cliente.
      const details = await tokenRes.json().catch(() => ({}))
      log.warn('token exchange failed', { details })
      return NextResponse.json({ error: t('whatsappTokenExchangeFailed') }, { status: 400 })
    }

    const { access_token } = (await tokenRes.json()) as { access_token: string }

    // 2. Subscribe our app to the WABA so we receive webhook events for it
    const subRes = await fetch(`${GRAPH_API_BASE}/${waba_id}/subscribed_apps`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access_token}` },
    })

    if (!subRes.ok) {
      const details = await subRes.json().catch(() => ({}))
      log.warn('WABA subscribe failed', { waba_id, details })
      return NextResponse.json({ error: t('whatsappSubscribeFailed') }, { status: 400 })
    }

    // 2b. Sin phone_number_id en el evento: el numero del WABA recien creado.
    let phone_number_id = parsed.data.phone_number_id
    if (!phone_number_id) {
      const listRes = await fetch(`${GRAPH_API_BASE}/${waba_id}/phone_numbers?fields=id`, {
        headers: { Authorization: `Bearer ${access_token}` },
      })
      const list = (await listRes.json().catch(() => ({}))) as { data?: { id: string }[] }
      phone_number_id = list.data?.[0]?.id
      if (!phone_number_id) {
        log.warn('WABA has no phone number', { waba_id, onboarding })
        return NextResponse.json({ error: t('whatsappConnectFailed') }, { status: 400 })
      }
    }

    // 3. Register the phone number on Cloud API (sets the two-step PIN). Idempotente.
    // Un numero de la app WhatsApp Business ya esta registrado: Meta pide
    // saltear este paso en coexistencia.
    const pin = process.env.META_DEFAULT_WABA_PIN
    if (pin && !isBusinessApp) {
      try {
        await registerPhoneNumber(phone_number_id, access_token, pin)
      } catch (err) {
        // El numero puede tener two-step con otro PIN, o estar ya activo en otra app.
        // No bloqueamos la conexion; el numero se conecta igual y se puede registrar a mano.
        console.error('WhatsApp register skipped:', err)
      }
    }

    // 4. Fetch phone number display info (to store the E.164 number)
    const phoneRes = await fetch(
      `${GRAPH_API_BASE}/${phone_number_id}?fields=display_phone_number,verified_name,quality_rating`,
      { headers: { Authorization: `Bearer ${access_token}` } }
    )

    const phoneData = (await phoneRes.json()) as { display_phone_number?: string }
    const phoneNumber = phoneData.display_phone_number ?? parsed.data.phone_number ?? ''

    // 4b. El numero puede haber quedado conectado a otra org (cuenta de prueba
    // borrada, re-onboarding). RLS no deja ver filas ajenas, asi que el chequeo
    // va con service client — solo despues de verificar que el caller es admin.
    // Si esa org quedo sin usuarios, liberamos el numero; si tiene usuarios
    // activos, es un conflicto real y respondemos claro.
    const serviceClient = await createServiceClient()
    const { data: existing } = await serviceClient
      .from('whatsapp_accounts')
      .select('id, org_id')
      .eq('phone_number_id', phone_number_id)
      .neq('org_id', userData.org_id)
      .maybeSingle()

    if (existing) {
      const { count } = await serviceClient
        .from('users')
        .select('id', { count: 'exact', head: true })
        .eq('org_id', existing.org_id)

      if (count === 0) {
        await serviceClient.from('whatsapp_accounts').delete().eq('id', existing.id)
      } else {
        return NextResponse.json(
          { error: t('whatsappNumberInUse') },
          { status: 409 }
        )
      }
    }

    // 5. Save routing identifiers. NO guardamos el access_token: el runtime usa el
    // System User token central (ver lib/whatsapp/token.ts).
    //
    // La columna access_token NO se nombra en el payload, ni siquiera como null.
    // authenticated ya no tiene privilegio sobre ella (CODE-151), y PostgREST
    // incluye en el INSERT/UPDATE toda clave presente en el body: mandar
    // `access_token: null` hacia fallar el upsert entero con
    // "permission denied for table whatsapp_accounts" (42501). La columna es
    // nullable y su default es null, asi que omitirla da el mismo resultado.
    const { data: waAccount, error } = await supabase
      .from('whatsapp_accounts')
      .upsert(
        {
          org_id: userData.org_id,
          waba_id,
          phone_number_id,
          phone_number: phoneNumber,
          status: 'active',
          connected_at: new Date().toISOString(),
        },
        { onConflict: 'org_id' }
      )
      .select('id, phone_number, status, connected_at')
      .single()

    if (error) throw error

    // 6. Coexistencia: pedir los contactos del celular (llegan por el webhook
    // smb_app_state_sync). Meta lo acepta una sola vez y dentro de 24h; si
    // falla no bloquea la conexion, el bot ya funciona sin la agenda.
    if (isBusinessApp) {
      try {
        const requestId = await requestSmbAppDataSync(phone_number_id, access_token, 'smb_app_state_sync')
        log.info('business app contact sync requested', { phone_number_id, request_id: requestId })
      } catch (err) {
        log.warn('business app contact sync request failed', { phone_number_id, error: err })
      }

      // Historial de chats (6 meses), despues de los contactos como pide Meta.
      // Llega por el webhook `history` (lib/whatsapp/history.ts). Igual que los
      // contactos: una sola vez, en 24h, y si falla la conexion sigue.
      if (await orgHasFeature(serviceClient, userData.org_id, 'historyImport')) {
        try {
          const requestId = await requestSmbAppDataSync(phone_number_id, access_token, 'history')
          log.info('business app history sync requested', { phone_number_id, request_id: requestId })
        } catch (err) {
          log.warn('business app history sync request failed', { phone_number_id, error: err })
        }
      }
    }

    return NextResponse.json({ success: true, account: waAccount })
  } catch (error) {
    console.error('WhatsApp connect error:', error)
    return NextResponse.json({ error: t('whatsappConnectFailed') }, { status: 500 })
  }
}
