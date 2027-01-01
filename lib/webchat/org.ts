import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { hasWebChat, type OrgFeatureFlags } from '@/lib/features'
import { orgInitials, orgLogoUrl } from '@/lib/orgLogo'
import type { BotConfig, Tour } from '@/types'
import { publicWebChat, type PublicWebChat } from './config'

export interface WebChatOrg {
  id: string
  config: PublicWebChat
}

// La agencia detras de /web-chat/<slug>. null = no existe, no tiene el chat web
// (flag y plan), no lo prendio o esta inactiva: la pagina no muestra nada.
export async function webChatOrg(service: SupabaseClient, slug: string): Promise<WebChatOrg | null> {
  if (!/^[a-z0-9-]{1,100}$/i.test(slug)) return null
  const { data, error } = await service
    .from('organizations')
    .select('id, name, logo_path, tours, bot_config, status, is_beta, features, plan')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw new Error(`web chat org lookup failed: ${error.message}`)
  const settings = (data?.bot_config as BotConfig | null)?.web_chat
  if (!data || data.status !== 'active' || !settings?.enabled || !hasWebChat(data as OrgFeatureFlags)) return null
  return {
    id: data.id,
    config: publicWebChat({
      name: data.name,
      logo: orgLogoUrl(data.logo_path),
      initials: orgInitials(data.name),
      tours: (Array.isArray(data.tours) ? data.tours : []) as Tour[],
      settings,
    }),
  }
}
