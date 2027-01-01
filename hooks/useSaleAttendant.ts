'use client'

import { useSyncExternalStore } from 'react'
import type { Attendant } from '@/types'

// Quien hizo la venta (flag attendantLock). Se marca Reservado desde el
// tablero, la ficha o el chat: en vez de pasar el nombre por cada pantalla, la
// API responde attendant_required y patchLead pregunta aca y reintenta.

let pending: ((answer: Attendant | null) => void) | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function askSaleAttendant(): Promise<Attendant | null> {
  pending?.(null)
  return new Promise((resolve) => {
    pending = resolve
    emit()
  })
}

export function answerSaleAttendant(answer: Attendant | null) {
  const resolve = pending
  pending = null
  emit()
  resolve?.(answer)
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

export function useSaleAttendantRequest(): boolean {
  return useSyncExternalStore(subscribe, () => pending !== null, () => false)
}
