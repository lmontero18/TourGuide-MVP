import type { SupabaseClient } from '@supabase/supabase-js'
import type { Attendant } from '@/types'

// Nombres del equipo que atiende con la cuenta compartida (flag attendants).
// RLS: cada org ve solo los suyos; cualquiera se agrega, solo el admin saca.

export async function listAttendants(supabase: SupabaseClient, orgId: string): Promise<Attendant[]> {
  const { data, error } = await supabase
    .from('attendants')
    .select('id, name')
    .eq('org_id', orgId)
    .is('archived_at', null)
    .order('name', { ascending: true })
  if (error) throw error
  return data ?? []
}

// Agrega un nombre. Si ya esta (mayusculas o espacios distintos, o lo agrego
// otro en el medio), devuelve el que existe en vez de repetirlo.
export async function addAttendant(supabase: SupabaseClient, orgId: string, rawName: string): Promise<Attendant> {
  const name = rawName.trim().replace(/\s+/g, ' ')
  const same = (a: Attendant) => a.name.trim().toLowerCase() === name.toLowerCase()
  const existing = (await listAttendants(supabase, orgId)).find(same)
  if (existing) return existing
  const { data, error } = await supabase
    .from('attendants')
    .insert({ org_id: orgId, name })
    .select('id, name')
    .single()
  if (data) return data
  // 23505 = el indice unico: alguien lo agrego recien.
  if (error?.code === '23505') {
    const again = (await listAttendants(supabase, orgId)).find(same)
    if (again) return again
  }
  throw error ?? new Error('attendant insert failed')
}

export async function archiveAttendant(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from('attendants').update({ archived_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

// La cuenta la usan varias personas (lo marca el admin en Agentes).
export async function getIsSharedAccount(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await supabase.from('users').select('is_shared').eq('id', userId).single()
  if (error) throw error
  return data.is_shared
}
