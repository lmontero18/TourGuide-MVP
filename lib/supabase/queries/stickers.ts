import type { SupabaseClient } from '@supabase/supabase-js'
import { MAX_STICKERS, STICKERS_BUCKET, type Sticker } from '@/lib/stickers'

// Stickers guardados de la org, el mas nuevo primero. RLS: solo los suyos.
export async function listStickers(supabase: SupabaseClient, orgId: string): Promise<Sticker[]> {
  const { data, error } = await supabase
    .from('stickers')
    .select('id, path')
    .eq('org_id', orgId)
    .order('created_at', { ascending: false })
    .limit(MAX_STICKERS)
  if (error) throw error
  return data ?? []
}

// path -> URL firmada (bucket privado), en un solo pedido.
export async function signStickers(
  supabase: SupabaseClient,
  paths: string[],
  ttlSeconds: number
): Promise<Map<string, string>> {
  if (!paths.length) return new Map()
  const { data, error } = await supabase.storage.from(STICKERS_BUCKET).createSignedUrls(paths, ttlSeconds)
  if (error) throw error
  return new Map(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])))
}
