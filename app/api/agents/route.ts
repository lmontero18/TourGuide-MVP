import { NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { createServiceClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { orgHasFeature } from '@/lib/features'
import { createLogger } from '@/lib/logger'

const log = createLogger({ route: 'agents' })

// Lista del equipo de la org. El estado (pendiente / activo) vive en
// auth.users, que solo se lee con service role — por eso es API route y no
// un select desde el cliente.
export async function GET() {
  const ctx = await requireAdmin()
  if (!ctx.ok) return ctx.response

  const service = await createServiceClient()
  const { data: members, error } = await service
    .from('users')
    .select('id, email, full_name, role, created_at, notify_scope, notify_sound')
    .eq('org_id', ctx.orgId)
    // El owner (dueño) es una cuenta fantasma: no aparece en Agentes.
    .neq('role', 'owner')
    .order('created_at', { ascending: true })

  if (error) {
    log.error('failed to list agents', { error, org_id: ctx.orgId })
    return NextResponse.json({ error: (await getTranslations('apiErrors'))('teamLoadFailed') }, { status: 500 })
  }

  // Cuentas que usan varias personas (flag attendantLock).
  const shared = new Set<string>()
  if (await orgHasFeature(service, ctx.orgId, 'attendantLock')) {
    const { data } = await service.from('users').select('id').eq('org_id', ctx.orgId).eq('is_shared', true)
    for (const u of data ?? []) shared.add(u.id)
  }

  // Equipos chicos (decenas): un getUserById por miembro. listUsers pagina
  // sobre TODOS los usuarios del proyecto, no sirve para filtrar por org.
  const agents = await Promise.all(
    (members ?? []).map(async (m) => {
      const { data } = await service.auth.admin.getUserById(m.id)
      const authUser = data?.user
      return {
        id: m.id,
        email: m.email,
        full_name: m.full_name,
        role: m.role,
        status: authUser?.email_confirmed_at ? 'active' : 'pending',
        invited_at: authUser?.invited_at ?? null,
        last_sign_in_at: authUser?.last_sign_in_at ?? null,
        is_self: m.id === ctx.userId,
        notify_scope: m.notify_scope,
        notify_sound: m.notify_sound,
        is_shared: shared.has(m.id),
      }
    })
  )

  return NextResponse.json({ agents })
}
