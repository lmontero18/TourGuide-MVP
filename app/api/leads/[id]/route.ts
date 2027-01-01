import { NextRequest, NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createLogger } from '@/lib/logger'
import type { LeadDetails, LeadField, LeadMetadata } from '@/types'
import { trackUsage } from '@/lib/usage/server'
import { getOrgFeatureFlags } from '@/lib/supabase/queries/organizations'
import { hasProFeature } from '@/lib/features'
import { checkSaleAttendant } from '@/lib/conversations/attendant'

const log = createLogger({ route: 'leads/[id]' })

const text = (max: number) => z.string().trim().max(max).nullable()

// Campos de la ficha que el equipo puede corregir. Cada uno que se toca queda
// bloqueado: la IA no vuelve a pisarlo.
const fieldsSchema = z
  .object({
    tour_interest: text(200),
    travel_date: text(120),
    group_size: text(120),
    quote: text(120),
    pickup: text(200),
    needs: text(300),
    language: text(40),
    travel_time: text(60),
    full_name: text(120),
    email: text(160),
    country: text(60),
    phone: text(40),
    summary: text(600),
    next_step: text(300),
  })
  .partial()

const patchSchema = z
  .object({
    status: z.enum(['new', 'contacted', 'qualified', 'converted', 'lost']).optional(),
    amount: z.number().nonnegative().max(10_000_000).nullable().optional(),
    currency: z.string().regex(/^[A-Z]{3}$/).nullable().optional(),
    fields: fieldsSchema.optional(),
    // "Todavía no" en el aviso "¿Ya reservó?" del chat.
    bookingDismissed: z.literal(true).optional(),
    // Quien hizo la venta (flag attendantLock, cuentas compartidas).
    attendantId: z.string().uuid().optional(),
  })
  .refine((v) => Object.keys(v).length > 0)

const DETAIL_KEYS = ['travel_date', 'group_size', 'quote', 'pickup', 'needs', 'language', 'travel_time', 'full_name', 'email', 'country', 'phone'] as const

// Mueve el lead de etapa y corrige su ficha (cualquier miembro de la org;
// RLS limita a los leads de la propia org).
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const t = await getTranslations('apiErrors')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: t('unauthorized') }, { status: 401 })
  // El owner (dueño) no edita leads: solo mira Metricas.
  const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
  if (!profile || profile.role === 'owner') return NextResponse.json({ error: t('forbidden') }, { status: 403 })

  const parsed = patchSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: t('invalidInput') }, { status: 400 })
  const input = parsed.data

  const { data: lead } = await supabase
    .from('leads')
    .select('id, org_id, metadata, locked_fields, status')
    .eq('id', id)
    .maybeSingle()
  if (!lead) return NextResponse.json({ error: t('leadNotFound') }, { status: 404 })

  // El estado del lead es de la ficha completa (Pro, CODE-203). En Starter se
  // corrigen datos y el monto, no el estado. La DB lo frena igual (trigger
  // leads_status_pro_only); aca se corta antes con un mensaje claro.
  const flags = input.status && input.status !== lead.status ? await getOrgFeatureFlags(lead.org_id) : null
  if (input.status && input.status !== lead.status && !hasProFeature(flags, 'leadsBoard')) {
    return NextResponse.json({ error: t('proOnly') }, { status: 403 })
  }

  const update: Record<string, unknown> = {}

  // Sin nombre no se marca la venta en una cuenta compartida.
  if (input.status === 'converted' && lead.status !== 'converted') {
    const seller = await checkSaleAttendant(supabase, flags, lead.org_id, user.id, input.attendantId)
    if (!seller.ok) return NextResponse.json({ error: t('saleAttendantRequired'), code: seller.code }, { status: 400 })
    if (seller.attendantId !== undefined) update.closed_by_attendant_id = seller.attendantId
  }

  if (input.status) {
    update.status = input.status
    const closed = input.status === 'converted' || input.status === 'lost'
    const wasClosed = lead.status === 'converted' || lead.status === 'lost'
    // closed_by = quien marco la venta o la perdida: las metricas del equipo
    // le atribuyen la venta.
    if (closed && !wasClosed) {
      update.closed_at = new Date().toISOString()
      update.closed_by = user.id
    }
    if (!closed) {
      update.closed_at = null
      update.closed_by = null
    }
  }
  if (input.amount !== undefined) update.amount = input.amount
  if (input.currency !== undefined) update.currency = input.currency

  if (input.fields) {
    const locked = new Set<LeadField>((lead.locked_fields ?? []) as LeadField[])
    const metadata: LeadDetails = { ...((lead.metadata ?? {}) as LeadDetails) }
    for (const [key, value] of Object.entries(input.fields) as [LeadField, string | null][]) {
      const clean = value?.trim() || null
      locked.add(key)
      if ((DETAIL_KEYS as readonly string[]).includes(key)) metadata[key as keyof LeadDetails] = clean
      else update[key] = clean
    }
    update.metadata = metadata
    update.locked_fields = [...locked]
  }

  if (input.bookingDismissed) {
    const metadata = (update.metadata ?? lead.metadata ?? {}) as LeadMetadata
    update.metadata = { ...metadata, booking_dismissed_at: new Date().toISOString() }
  }

  const { data, error } = await supabase
    .from('leads')
    .update(update)
    .eq('id', id)
    .select('id')
    .maybeSingle()
  if (error || !data) {
    log.error('lead update failed', { error, org_id: lead.org_id, lead_id: id })
    return NextResponse.json({ error: t('leadUpdateFailed') }, { status: 500 })
  }
  const ua = request.headers.get('user-agent')
  const usage = { orgId: lead.org_id, userId: user.id, userAgent: ua }
  if (input.status && input.status !== lead.status) {
    trackUsage({ ...usage, event: 'lead_stage', props: { from: lead.status, to: input.status } })
  }
  if (input.amount !== undefined) trackUsage({ ...usage, event: 'lead_amount' })
  if (input.fields) trackUsage({ ...usage, event: 'lead_edit', props: { fields: Object.keys(input.fields) } })
  return NextResponse.json({ ok: true })
}
