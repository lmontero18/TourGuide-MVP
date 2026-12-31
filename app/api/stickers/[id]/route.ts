import { NextRequest, NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { getOrgFeatureFlags } from '@/lib/supabase/queries/organizations'
import { hasFeature } from '@/lib/features'
import { getAgentOrg } from '@/lib/conversations/agentSend'
import { STICKERS_BUCKET } from '@/lib/stickers'
import { createLogger } from '@/lib/logger'

const log = createLogger({ route: 'stickers/[id]' })

// Quita un sticker de la lista del equipo. Los que ya se mandaron se siguen
// viendo: cada envio tiene su copia en chat-media.
export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const t = await getTranslations('apiErrors')
  const agent = await getAgentOrg(await createClient())
  if (!agent) return NextResponse.json({ error: t('unauthorized') }, { status: 401 })
  if (!hasFeature(await getOrgFeatureFlags(agent.orgId), 'stickers')) {
    return NextResponse.json({ error: t('forbidden') }, { status: 403 })
  }

  const service = await createServiceClient()
  const { data, error } = await service
    .from('stickers')
    .delete()
    .eq('id', id)
    .eq('org_id', agent.orgId)
    .select('path')
    .maybeSingle()
  if (error) {
    log.error('sticker delete failed', { error, org_id: agent.orgId })
    return NextResponse.json({ error: t('stickerDeleteFailed') }, { status: 500 })
  }
  if (data) {
    // Si el archivo no se borra solo ocupa espacio: ya no esta en la lista.
    const { error: removeError } = await service.storage.from(STICKERS_BUCKET).remove([data.path])
    if (removeError) log.warn('sticker file not removed', { error: removeError, org_id: agent.orgId, path: data.path })
  }
  return NextResponse.json({ success: true })
}
