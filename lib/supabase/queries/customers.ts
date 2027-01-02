import type { SupabaseClient } from '@supabase/supabase-js'
import type { ContactNote, CustomerFilter, CustomerPage, CustomerTrip } from '@/lib/customers'

// Clientes (flag customers). RLS: cada org ve solo los suyos. La lista y las
// notas son Pro tambien en la DB (auth_org_starter_gated).

export const CUSTOMERS_PAGE = 50

export async function searchCustomers(
  supabase: SupabaseClient,
  { query, filter, offset }: { query: string; filter: CustomerFilter; offset: number },
): Promise<CustomerPage> {
  const { data, error } = await supabase.rpc('search_customers', {
    p_query: query,
    p_filter: filter,
    p_limit: CUSTOMERS_PAGE,
    p_offset: offset,
  })
  if (error) throw error
  return data as CustomerPage
}

export async function listCustomerTrips(supabase: SupabaseClient, contactId: string): Promise<CustomerTrip[]> {
  const { data, error } = await supabase
    .from('leads')
    .select('id, status, tour_interest, amount, currency, metadata, created_at')
    .eq('contact_id', contactId)
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) throw error
  return (data ?? []) as CustomerTrip[]
}

export async function listContactNotes(supabase: SupabaseClient, contactId: string): Promise<ContactNote[]> {
  const { data, error } = await supabase
    .from('contact_notes')
    .select('id, body, created_at, author:users!contact_notes_author_id_fkey(full_name, email)')
    .eq('contact_id', contactId)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return (data ?? []) as unknown as ContactNote[]
}

export async function addContactNote(
  supabase: SupabaseClient,
  note: { org_id: string; contact_id: string; author_id: string; body: string },
): Promise<void> {
  const { error } = await supabase.from('contact_notes').insert(note)
  if (error) throw error
}

export async function deleteContactNote(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from('contact_notes').delete().eq('id', id)
  if (error) throw error
}
