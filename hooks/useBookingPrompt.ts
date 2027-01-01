'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { useCelebrateSale } from '@/hooks/useCelebrateSale'
import type { ConversationLead, LeadPatch } from '@/hooks/useLeads'
import { hasFeature, hasProFeature } from '@/lib/features'
import { pendingBookingSignal } from '@/lib/leads/bookingSignal'

// 'ask' = hay señal de venta · 'resolve' = van a cerrar el chat sin contestarla
// · 'amount' = ya quedo Reservado, falta el monto.
export type BookingStep = 'ask' | 'resolve' | 'amount'

// "Marcar reservado" dentro del chat (flag bookingPrompt): el boton del
// encabezado y el aviso sobre la caja de texto. Nunca salen los dos a la vez.
export function useBookingPrompt({ lead, update }: Pick<ConversationLead, 'lead' | 'update'>) {
  const t = useTranslations('dashboard.leads')
  const { featureFlags } = useAuth()
  const celebrate = useCelebrateSale()
  const [override, setOverride] = useState<Exclude<BookingStep, 'ask'> | null>(null)
  const [busy, setBusy] = useState(false)
  // "Todavía no" se ve al instante, antes de que vuelva la ficha guardada.
  const [dismissedAt, setDismissedAt] = useState<string | null>(null)

  // Starter no tiene estado del lead (CODE-203): ahi no hay "Reservado".
  const enabled = hasFeature(featureFlags, 'bookingPrompt') && hasProFeature(featureFlags, 'leadsBoard')
  const open = enabled && !!lead && lead.status !== 'converted' && lead.status !== 'lost'
  const signalAt = lead?.metadata?.booking_signal_at ?? null
  const signal = open && signalAt !== dismissedAt ? pendingBookingSignal(lead) : null
  const amountPending = override === 'amount' && enabled && lead?.amount == null
  const step: BookingStep | null = amountPending ? 'amount' : signal ? (override === 'resolve' ? 'resolve' : 'ask') : null

  const save = async (patch: LeadPatch) => {
    if (!lead || busy) return false
    setBusy(true)
    const res = await update(lead.id, patch)
    setBusy(false)
    if (!res.ok) toast.error(res.error || t('saveError'))
    return res.ok
  }

  return {
    step,
    signal,
    busy,
    canBook: open && !step,
    // Queda Reservado con el primer toque: si se van sin poner el monto, la
    // venta igual cuenta. El monto se pide despues, como en la ficha.
    book: async () => {
      if (!(await save({ status: 'converted' }))) return false
      if (lead?.amount == null) setOverride('amount')
      celebrate()
      return true
    },
    dismiss: async () => {
      if (!(await save({ bookingDismissed: true }))) return false
      setDismissedAt(signalAt)
      setOverride(null)
      return true
    },
    askBeforeResolve: () => setOverride('resolve'),
    saveAmount: async (amount: number | null, currency: string) => {
      if (amount === null || (await save({ amount, currency }))) setOverride(null)
    },
  }
}

export type BookingPromptState = ReturnType<typeof useBookingPrompt>
