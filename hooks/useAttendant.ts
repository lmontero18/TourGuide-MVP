'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { queryKeys } from '@/lib/query/keys'
import { hasFeature } from '@/lib/features'
import { addAttendant, archiveAttendant, getIsSharedAccount, listAttendants } from '@/lib/supabase/queries/attendants'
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

// Los nombres de la org, sin importar quien esta atendiendo.
export function useAttendantList(enabled: boolean) {
  const { orgId } = useAuth()
  const queryClient = useQueryClient()
  const list = useQuery({
    queryKey: queryKeys.attendants(orgId),
    queryFn: () => listAttendants(createClient(), orgId!),
    enabled: enabled && !!orgId,
  })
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
      await queryClient.invalidateQueries({ queryKey: queryKeys.attendants(orgId) })
    },
    [orgId, queryClient],
  )
  return { attendants: list.data ?? [], loading: enabled && list.isPending, add, archive }
}

// Cuanto dura el nombre en un chat sin que nadie escriba.
const LOCK_IDLE_MS = 5 * 60_000

// Cuenta compartida (flag attendantLock): el nombre vale solo para el chat
// abierto. Se pierde al pasar a otro, al recargar o tras 5 minutos sin usar el
// campo, asi en una misma computadora nadie escribe con el nombre de otro.
export function useAttendantLock(conversationId: string) {
  const { user, orgId, featureFlags, role } = useAuth()
  const active = !!orgId && role !== 'owner' && hasFeature(featureFlags, 'attendants') && hasFeature(featureFlags, 'attendantLock')
  const queryClient = useQueryClient()
  const sharedKey = queryKeys.sharedAccount(user?.id ?? null)
  const shared = useQuery({
    queryKey: sharedKey,
    queryFn: () => getIsSharedAccount(createClient(), user!.id),
    enabled: active && !!user,
  })
  const required = active && shared.data === true
  const { attendants, loading, add } = useAttendantList(required)

  const [chosen, setChosen] = useState<{ conversationId: string; attendant: Attendant } | null>(null)
  const usedAt = useRef(0)
  const current = required && chosen?.conversationId === conversationId ? chosen.attendant : null

  const choose = useCallback(
    (attendant: Attendant) => {
      usedAt.current = Date.now()
      setChosen({ conversationId, attendant })
    },
    [conversationId],
  )
  const touch = useCallback(() => {
    usedAt.current = Date.now()
  }, [])
  // La API lo rechazo: el admin saco el nombre, o recien marco la cuenta.
  const forget = useCallback(() => {
    setChosen(null)
    void queryClient.invalidateQueries({ queryKey: ['shared-account'] })
    void queryClient.invalidateQueries({ queryKey: queryKeys.attendants(orgId) })
  }, [orgId, queryClient])

  useEffect(() => {
    if (!current) return
    const timer = setInterval(() => {
      if (Date.now() - usedAt.current >= LOCK_IDLE_MS) setChosen(null)
    }, 10_000)
    return () => clearInterval(timer)
  }, [current])

  return {
    // El flag esta prendido: reemplaza a la pregunta una vez por aparato.
    active,
    // Todavia no se sabe si la cuenta es compartida.
    checking: active && shared.isPending,
    required,
    current,
    attendants,
    loading,
    add,
    choose,
    touch,
    forget,
  }
}

// Con el flag attendantLock no se usa: pregunta useAttendantLock en cada chat.
export function useAttendant() {
  const { orgId, featureFlags, role, loading: authLoading } = useAuth()
  // El owner (dueño) no escribe: solo mira Metricas, no se le pide nombre.
  const enabled =
    !!orgId && role !== 'owner' && hasFeature(featureFlags, 'attendants') && !hasFeature(featureFlags, 'attendantLock')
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
