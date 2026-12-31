import type { SupabaseClient } from '@supabase/supabase-js'
import type { QuickReply } from '@/lib/quickReplies'

// Respuestas rapidas de la agencia (flag quickReplies). RLS: cada org ve solo
// las suyas y todo el equipo las edita, menos el owner.

export async function listQuickReplies(supabase: SupabaseClient, orgId: string): Promise<QuickReply[]> {
  const { data, error } = await supabase
    .from('quick_replies')
    .select('id, name, body')
    .eq('org_id', orgId)
    .order('name', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function createQuickReply(supabase: SupabaseClient, orgId: string, input: Omit<QuickReply, 'id'>): Promise<void> {
  const { error } = await supabase.from('quick_replies').insert({ org_id: orgId, ...input })
  if (error) throw error
}

// Con RLS, tocar una que ya no existe no da error, solo cero filas: con
// .single() se avisa en vez de decir "guardada".
export async function updateQuickReply(supabase: SupabaseClient, { id, ...input }: QuickReply): Promise<void> {
  const { error } = await supabase.from('quick_replies').update(input).eq('id', id).select('id').single()
  if (error) throw error
}

export async function deleteQuickReply(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from('quick_replies').delete().eq('id', id)
  if (error) throw error
}
