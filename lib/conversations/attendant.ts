import type { SupabaseClient } from '@supabase/supabase-js'
import { hasFeature, type OrgFeatureFlags } from '@/lib/features'
import { getIsSharedAccount } from '@/lib/supabase/queries/attendants'

// Quien esta atendiendo (flag attendants). Con la cuenta compartida del equipo
// cada mensaje que sale del panel lleva el nombre de quien lo manda; sin
// nombre no sale. Se chequea ANTES de tomar la conversacion y de llamar a Meta.
//
// Sin el flag se ignora lo que mande el navegador (null). Con el flag, el
// nombre tiene que ser de la lista de la org y no estar archivado: si el admin
// lo saco, el panel vuelve a pedir el nombre (code attendant_required).
//
// Con attendantLock solo se pide en las cuentas compartidas (users.is_shared):
// quien tiene la suya ya se identifica con ella.

export type AttendantCheck = { ok: true; attendantId: string | null } | { ok: false; code: 'attendant_required' }

export async function checkAttendant(
  supabase: SupabaseClient,
  orgId: string,
  userId: string,
  attendantId: string | null | undefined,
): Promise<AttendantCheck> {
  const { data: org } = await supabase.from('organizations').select('is_beta, features').eq('id', orgId).maybeSingle()
  const flags = org as OrgFeatureFlags | null
  if (!hasFeature(flags, 'attendants')) return { ok: true, attendantId: null }
  if (hasFeature(flags, 'attendantLock') && !(await getIsSharedAccount(supabase, userId))) return { ok: true, attendantId: null }
  if (!attendantId) return { ok: false, code: 'attendant_required' }
  const { data } = await supabase
    .from('attendants')
    .select('id')
    .eq('id', attendantId)
    .eq('org_id', orgId)
    .is('archived_at', null)
    .maybeSingle()
  return data ? { ok: true, attendantId: data.id } : { ok: false, code: 'attendant_required' }
}

// Marcar una venta: con attendantLock la cuenta compartida dice quien la hizo.
// undefined = la org no lo usa, no hay nada que guardar.
export async function checkSaleAttendant(
  supabase: SupabaseClient,
  flags: OrgFeatureFlags | null,
  orgId: string,
  userId: string,
  attendantId: string | null | undefined,
): Promise<{ ok: true; attendantId: string | null | undefined } | { ok: false; code: 'attendant_required' }> {
  if (!hasFeature(flags, 'attendantLock')) return { ok: true, attendantId: undefined }
  return checkAttendant(supabase, orgId, userId, attendantId)
}
