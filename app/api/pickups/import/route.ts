import { NextRequest, NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { requireKnowledgeEditor } from '@/lib/auth/requireKnowledgeEditor'
import { getOrgFeatureFlags } from '@/lib/supabase/queries/organizations'
import { hasFeature, hasProFeature } from '@/lib/features'
import { buildPickupDraft, parsePickupWorkbook } from '@/lib/pickups/parseSheet'
import { readPickupPdf } from '@/lib/ai/pickupTable'
import { createLogger } from '@/lib/logger'

const log = createLogger({ route: 'pickups/import' })

// Un PDF se lee con IA y puede tardar (varias paginas).
export const maxDuration = 120

const MAX_BYTES = 5 * 1024 * 1024
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

// POST — lee el Excel (o el PDF, flag pickupsPdf) de recogidas y devuelve un
// borrador para revisar.
// NO guarda nada: el guardado es el PUT de /api/pickups despues de revisar.
export async function POST(request: NextRequest) {
  const t = await getTranslations('apiErrors')
  const auth = await requireKnowledgeEditor()
  if (!auth.ok) return auth.response
  const flags = await getOrgFeatureFlags(auth.orgId)
  if (!hasFeature(flags, 'pickups')) {
    return NextResponse.json({ error: t('forbidden') }, { status: 403 })
  }
  // Recogidas es Pro (CODE-205).
  if (!hasProFeature(flags, 'pickups')) {
    return NextResponse.json({ error: t('proOnly') }, { status: 403 })
  }

  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: t('invalidInput') }, { status: 400 })
  const name = file.name.toLowerCase()
  const isPdf = name.endsWith('.pdf') || file.type === 'application/pdf'
  const isXlsx = name.endsWith('.xlsx') || file.type === XLSX_MIME
  // El .xls viejo es otro formato que exceljs no lee.
  if (isPdf ? !hasFeature(flags, 'pickupsPdf') : !isXlsx) {
    return NextResponse.json({ error: t(hasFeature(flags, 'pickupsPdf') ? 'pickupsFileType' : 'pickupsXlsxOnly') }, { status: 400 })
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: t('pickupsFileTooBig') }, { status: 400 })

  try {
    const buffer = await file.arrayBuffer()
    const draft = isPdf
      ? buildPickupDraft(
          await readPickupPdf(file.name || 'recogidas.pdf', `data:application/pdf;base64,${Buffer.from(buffer).toString('base64')}`)
        )
      : await parsePickupWorkbook(buffer)
    if (!draft.zones.length || !draft.columns.length) {
      return NextResponse.json({ error: t('pickupsNothingFound') }, { status: 422 })
    }
    return NextResponse.json({ draft })
  } catch (error) {
    // Un archivo roto o protegido con clave no es un error nuestro: se avisa.
    log.warn('could not read pickups file', { error, org_id: auth.orgId, pdf: isPdf })
    return NextResponse.json({ error: t('pickupsUnreadable') }, { status: 422 })
  }
}
