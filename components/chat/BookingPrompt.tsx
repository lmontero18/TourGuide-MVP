"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { CircleDollarSign } from "lucide-react";
import type { BookingPromptState } from "@/hooks/useBookingPrompt";
import type { LeadWithContact } from "@/hooks/useLeads";
import { CURRENCIES, numericOnly, toNumber } from "@/components/leads/amount";
import { Alert, Button } from "@/components/ui/tourfy";
import { suggestAmount } from "@/lib/leads/quoteAmount";

interface BookingPromptProps {
  booking: BookingPromptState;
  lead: LeadWithContact;
  /** Cerrar el chat: la pregunta sale antes de resolver */
  onResolve: () => void;
}

// Aviso sobre la caja de texto (flag bookingPrompt): "¿Ya reservó?" cuando
// parece vendido, y despues el monto en la misma linea.
export default function BookingPrompt({ booking, lead, onResolve }: BookingPromptProps) {
  const t = useTranslations("dashboard.chat.booking");
  const { step, signal, busy } = booking;
  if (!step) return null;

  const resolving = step === "resolve";
  const answer = async (save: () => Promise<boolean>) => {
    if ((await save()) && resolving) onResolve();
  };

  return (
    <div style={{ padding: "8px 20px 0" }}>
      {step === "amount" ? (
        <AmountStep lead={lead} booking={booking} />
      ) : (
        <Alert
          icon={CircleDollarSign}
          className="tf-booking"
          title={t(resolving ? "resolveTitle" : "title")}
          actions={
            <>
              <Button variant="ghost" onClick={() => void answer(booking.dismiss)} disabled={busy}>
                {t(resolving ? "resolveNo" : "notYet")}
              </Button>
              <Button variant="success" onClick={() => void answer(booking.book)} disabled={busy}>
                {t("mark")}
              </Button>
            </>
          }
        >
          {signal && t(`reasons.${signal}`)}
        </Alert>
      )}
    </div>
  );
}

function AmountStep({ lead, booking }: Pick<BookingPromptProps, "lead" | "booking">) {
  const t = useTranslations("dashboard.chat.booking");
  const tl = useTranslations("dashboard.leads");
  const suggestion = suggestAmount(lead.metadata?.quote, lead.metadata?.group_size);
  const [draft, setDraft] = useState(suggestion ? String(suggestion.amount) : "");
  const [currency, setCurrency] = useState(lead.currency ?? suggestion?.currency ?? "USD");

  const save = () => {
    const amount = toNumber(draft);
    if (Number.isNaN(amount)) return toast.error(tl("amountInvalid"));
    void booking.saveAmount(amount, currency);
  };

  return (
    <Alert
      icon={CircleDollarSign}
      className="tf-booking"
      title={<label htmlFor="booking-amount">{t("amount")}</label>}
      actions={
        <>
          <input
            id="booking-amount"
            autoFocus
            inputMode="decimal"
            value={draft}
            onChange={(e) => setDraft(numericOnly(e.target.value))}
            onKeyDown={(e) => e.key === "Enter" && save()}
            placeholder="0"
            className="tf-panel-num"
          />
          <select aria-label={tl("currency")} value={currency} onChange={(e) => setCurrency(e.target.value)} className="tf-panel-select">
            {[...new Set([currency, ...CURRENCIES])].map((c) => <option key={c}>{c}</option>)}
          </select>
          <Button variant="success" onClick={save} disabled={booking.busy}>{t("save")}</Button>
        </>
      }
    />
  );
}
