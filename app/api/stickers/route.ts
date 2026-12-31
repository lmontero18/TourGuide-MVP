import { createHash } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import * as Sentry from '@sentry/nextjs'
import { z } from 'zod'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { getOrgFeatureFlags } from '@/lib/supabase/queries/organizations'
import { hasFeature } from '@/lib/features'
import { getAgentOrg } from '@/lib/conversations/agentSend'
import { MAX_STICKERS, STICKERS_BUCKET, STICKER_UPLOAD_MAX_BYTES, STICKER_UPLOAD_TYPES } from '@/lib/stickers'
import { parseSticker } from '@/lib/whatsapp/placeholders'
import { toSticker } from '@/lib/whatsapp/stickerFile'
import { createLogger } from '@/lib/logger'

const log = createLogger({ route: 'stickers' })

const saveSchema = z.object({ messageId: z.string().uuid() })

type Source = { ok: true; file: Buffer } | { ok: false; error: 'invalidInput' | 'stickerType' | 'stickerTooLarge' | 'stickerGone'; status: number }

// Un sticker de un chat ({ messageId }) o una imagen del equipo (multipart `file`).
async function readSource(request: NextRequest, supabase: Awaited<ReturnType<typeof createClient>>): Promise<Source> {
  if (request.headers.get('content-type')?.startsWith('multipart/form-data')) {
    const form = await request.formData().catch(() => null)
    const file = form?.get('file')
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: 'invalidInput', status: 400 }
    if (!STICKER_UPLOAD_TYPES.includes(file.type)) return { ok: false, error: 'stickerType', status: 400 }
    if (file.size > STICKER_UPLOAD_MAX_BYTES) return { ok: false, error: 'stickerTooLarge', status: 413 }
    return { ok: true, file: Buffer.from(await file.arrayBuffer()) }
  }

  const parsed = saveSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return { ok: false, error: 'invalidInput', status: 400 }
  // RLS: solo encuentra mensajes de su org.
  const { data: message } = await supabase
    .from('messages')
    .select('content, media_url')
    .eq('id', parsed.data.messageId)
    .maybeSingle()
  if (!message || !parseSticker(message.content)) return { ok: false, error: 'invalidInput', status: 400 }
  // Los archivos del chat se borran a los 90 dias.
  if (!message.media_url) return { ok: false, error: 'stickerGone', status: 410 }
  const { data: file } = await supabase.storage.from('chat-media').download(message.media_url)
  if (!file) return { ok: false, error: 'stickerGone', status: 410 }
  return { ok: true, file: Buffer.from(await file.arrayBuffer()) }
}

// Guarda un sticker para todo el equipo. Repetido: devuelve el que ya estaba.
export async function POST(request: NextRequest) {
  const t = await getTranslations('apiErrors')
  const supabase = await createClient()
  const agent = await getAgentOrg(supabase)
  if (!agent) return NextResponse.json({ error: t('unauthorized') }, { status: 401 })
  if (!hasFeature(await getOrgFeatureFlags(agent.orgId), 'stickers')) {
    return NextResponse.json({ error: t('forbidden') }, { status: 403 })
  }

  const source = await readSource(request, supabase)
  if (!source.ok) return NextResponse.json({ error: t(source.error) }, { status: source.status })

  const orgLog = log.child({ org_id: agent.orgId })
  let file: Buffer
  try {
    file = await toSticker(source.file)
  } catch (error) {
    orgLog.warn('sticker conversion failed', { error })
    return NextResponse.json({ error: t('stickerType') }, { status: 400 })
  }

  const hash = createHash('sha256').update(file).digest('hex')
  const findExisting = async () => {
    const { data } = await supabase
      .from('stickers')
      .select('id, path')
      .eq('org_id', agent.orgId)
      .eq('hash', hash)
      .maybeSingle()
    return data
  }
  const [existing, { count, error: countError }] = await Promise.all([
    findExisting(),
    supabase.from('stickers').select('id', { count: 'exact', head: true }).eq('org_id', agent.orgId),
  ])
  if (existing) return NextResponse.json({ sticker: existing })
  if (countError) {
    orgLog.error('sticker count failed', { error: countError })
    return NextResponse.json({ error: t('uploadFailed') }, { status: 500 })
  }
  if ((count ?? 0) >= MAX_STICKERS) {
    return NextResponse.json({ error: t('stickerLimit', { max: MAX_STICKERS }) }, { status: 409 })
  }

  const service = await createServiceClient()
  const path = `${agent.orgId}/${crypto.randomUUID()}.webp`
  const { error: uploadError } = await service.storage
    .from(STICKERS_BUCKET)
    .upload(path, file, { contentType: 'image/webp' })
  if (uploadError) {
    orgLog.error('sticker upload failed', { error: uploadError })
    Sentry.captureException(new Error(`sticker upload failed: ${uploadError.message}`), { tags: { org_id: agent.orgId } })
    return NextResponse.json({ error: t('uploadFailed') }, { status: 500 })
  }

  const { data: sticker, error } = await service
    .from('stickers')
    .insert({ org_id: agent.orgId, path, hash, created_by: agent.userId })
    .select('id, path')
    .single()
  if (sticker) return NextResponse.json({ sticker }, { status: 201 })

  await service.storage.from(STICKERS_BUCKET).remove([path])
  // 23505: otra persona guardo el mismo recien.
  const again = error?.code === '23505' ? await findExisting() : null
  if (again) return NextResponse.json({ sticker: again })
  orgLog.error('sticker save failed', { error })
  return NextResponse.json({ error: t('uploadFailed') }, { status: 500 })
}
