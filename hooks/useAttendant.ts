'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { queryKeys } from '@/lib/query/keys'
import { hasFeature } from '@/lib/features'
import { addAttendant, archiveAttendant, listAttendants } from '@/lib/supabase/queries/attendants'
import { useAuth } from '@/hooks/useAuth'
import type { Attendant } from '@/types'

// Quien esta atendiendo (flag attendants). El nombre elegido se guarda en ESTE
// aparato (localStorage, por org): Jordy en su compu y Meybelline en su celular
// usan la misma cuenta a la vez y cada mensaje sale con su nombre.

const EVENT = 'tourfy:attendant'
const storageKey = (orgId: string) => `tourfy.attendant.${orgId}`

function parseStored(raw: string): Attendant | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Attendant
    return parsed?.id && parsed.name ? { id: parsed.id, name: parsed.name } : null
  } catch {
    return null
  }
}

// Mismo string mientras no cambie: useSyncExternalStore compara por valor.
function snapshot(orgId: string | null): string {
  if (!orgId || typeof window === 'undefined') return ''
  return window.localStorage.getItem(storageKey(orgId)) ?? ''
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(EVENT, onChange)
  }
}

function writeStored(orgId: string, value: Attendant | null) {
  if (value) window.localStorage.setItem(storageKey(orgId), JSON.stringify({ id: value.id, name: value.name }))
  else window.localStorage.removeItem(storageKey(orgId))
  window.dispatchEvent(new Event(EVENT))
}

// "Cambiar" abre la pantalla sin borrar el nombre actual (si cancela, sigue).
let pickerOpen = false
function setPickerOpen(open: boolean) {
  pickerOpen = open
  window.dispatchEvent(new Event(EVENT))
}

export function useAttendant() {
  const { orgId, featureFlags, role, loading: authLoading } = useAuth()
  // El owner (dueño) no escribe: solo mira Metricas, no se le pide nombre.
  const enabled = !!orgId && role !== 'owner' && hasFeature(featureFlags, 'attendants')
  const queryClient = useQueryClient()

  const list = useQuery({
    queryKey: queryKeys.attendants(orgId),
    queryFn: () => listAttendants(createClient(), orgId!),
    enabled,
  })

  const raw = useSyncExternalStore(subscribe, () => snapshot(orgId), () => '')
  const opened = useSyncExternalStore(subscribe, () => pickerOpen, () => false)
  const stored = useMemo(() => parseStored(raw), [raw])
  // Si el admin lo saco de la lista, el nombre guardado ya no vale.
  const current = stored && list.data && !list.data.some((a) => a.id === stored.id) ? null : stored

  const choose = useCallback(
    (a: Attendant) => {
      if (!orgId) return
      writeStored(orgId, a)
      setPickerOpen(false)
    },
    [orgId],
  )

  const forget = useCallback(() => {
    if (orgId) writeStored(orgId, null)
  }, [orgId])

  const add = useCallback(
    async (name: string) => {
      const a = await addAttendant(createClient(), orgId!, name)
      await queryClient.invalidateQueries({ queryKey: queryKeys.attendants(orgId) })
      return a
    },
    [orgId, queryClient],
  )

  const archive = useCallback(
    async (id: string) => {
      await archiveAttendant(createClient(), id)
      if (stored?.id === id && orgId) writeStored(orgId, null)
      await queryClient.invalidateQueries({ queryKey: queryKeys.attendants(orgId) })
    },
    [orgId, queryClient, stored?.id],
  )

  return {
    enabled,
    // Todavia no se sabe si hace falta (flags o lista cargando).
    loading: authLoading || (enabled && list.isPending),
    attendants: list.data ?? [],
    current: enabled ? current : null,
    // Pantalla abierta: sin nombre elegido o porque toco "Cambiar".
    pickerOpen: enabled && !authLoading && !list.isPending && (!current || opened),
    canArchive: role === 'admin',
    choose,
    forget,
    add,
    archive,
    openPicker: () => setPickerOpen(true),
    closePicker: () => setPickerOpen(false),
  }
}
