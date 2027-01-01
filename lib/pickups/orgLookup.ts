import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { orgHasFeature, orgHasPlan } from '@/lib/features'
import type { PickupPlace, PickupTime, PickupTour, PickupZone, Tour } from '@/types'
import { lookupPickup, pickupInstruction } from './lookup'

// Lo que responde la tool `get_pickup_times`: la llama N8N (WhatsApp, por
// /api/internal/pickups) y el bot del chat web (lib/webchat/bot.ts).
export async function lookupOrgPickup(
  supabase: SupabaseClient,
  orgId: string,
  tour: string | null | undefined,
  hotel: string | null | undefined
) {
  // Sin el feature, o en Starter (Recogidas es Pro, CODE-205), la tool no
  // deberia estar en el prompt; si igual llega, se responde como "sin datos"
  // para que el bot no invente y pase con el equipo. Las recogidas cargadas
  // no se tocan.
  const enabled = (await orgHasFeature(supabase, orgId, 'pickups')) && (await orgHasPlan(supabase, orgId, 'pro'))

  const [org, zones, places, tours, times] = enabled
    ? await Promise.all([
        supabase.from('organizations').select('tours').eq('id', orgId).single(),
        supabase.from('pickup_zones').select('id, name, sort').eq('org_id', orgId).order('sort'),
        supabase.from('pickup_places').select('id, zone_id, name, aliases').eq('org_id', orgId),
        supabase.from('pickup_tours').select('tour_id, departures, operator, sort').eq('org_id', orgId).order('sort'),
        supabase.from('pickup_times').select('tour_id, departure, zone_id, place_id, pickup_time').eq('org_id', orgId),
      ])
    : []

  const error = org?.error ?? zones?.error ?? places?.error ?? tours?.error ?? times?.error
  if (error) throw error

  const result = lookupPickup(
    {
      zones: (zones?.data ?? []) as PickupZone[],
      places: (places?.data ?? []) as PickupPlace[],
      tours: (tours?.data ?? []) as PickupTour[],
      times: (times?.data ?? []) as PickupTime[],
    },
    (Array.isArray(org?.data?.tours) ? org.data.tours : []) as unknown as Tour[],
    tour ?? null,
    hotel ?? null
  )
  return { ...result, instruction: pickupInstruction(result) }
}
