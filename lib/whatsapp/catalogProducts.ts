import type { SupabaseClient } from '@supabase/supabase-js'
import type { Logger } from '@/lib/logger'
import { detailedOrderContent, orderCodes, withNames, type OrderData } from './order'

// Nombres que el equipo ya puso a los codigos de este pedido. Si la consulta
// falla el pedido sigue, sin nombres.
export async function nameOrder(service: SupabaseClient, orgId: string, order: OrderData, log: Logger): Promise<OrderData> {
  const codes = orderCodes(order)
  if (!codes.length) return order
  const { data, error } = await service.from('catalog_products').select('code, name').eq('org_id', orgId).in('code', codes)
  if (error) log.error('catalog product names failed', { error, org_id: orgId })
  return withNames(order, new Map((data ?? []).map((p) => [p.code as string, p.name as string])))
}

const MAX_ORDERS = 200

// Guarda el nombre y lo pone en los pedidos ya recibidos con ese codigo (los
// mas recientes). El chat abierto se entera por Realtime.
export async function saveProductName(service: SupabaseClient, orgId: string, code: string, name: string): Promise<void> {
  const { error } = await service
    .from('catalog_products')
    .upsert({ org_id: orgId, code, name, updated_at: new Date().toISOString() }, { onConflict: 'org_id,code' })
  if (error) throw error

  const { data, error: ordersError } = await service
    .from('messages')
    .select('id, order_data, conversations!inner(org_id)')
    .eq('conversations.org_id', orgId)
    .contains('order_data', { items: [{ code }] })
    .order('created_at', { ascending: false })
    .limit(MAX_ORDERS)
  if (ordersError) throw ordersError

  const names = new Map([[code, name]])
  const results = await Promise.all(
    (data ?? []).map((m) => {
      const order = withNames(m.order_data as OrderData, names)
      return service
        .from('messages')
        .update({ order_data: order, content: detailedOrderContent(order).slice(0, 8192) })
        .eq('id', m.id)
    })
  )
  const failed = results.find((r) => r.error)
  if (failed?.error) throw failed.error
}
