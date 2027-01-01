"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CircleDollarSign } from "lucide-react";
import type { ConversationLead } from "@/hooks/useLeads";
import { Alert, Button } from "@/components/ui/tourfy";
import { suggestAmount } from "@/lib/leads/quoteAmount";

// PROTOTIPO para la maqueta: textos fijos en español, sin flag ni i18n.
export default function BookingPrompt({ lead, update, reason, onDismiss, editing }: Pick<ConversationLead, "lead" | "update"> & { reason: string | null; onDismiss: () => void; editing: boolean }) {
  const suggestion = suggestAmount(lead?.metadata?.quote, lead?.metadata?.group_size);
  const [amountStep, setAmountStep] = useState(false);
  const [draft, setDraft] = useState(suggestion ? String(suggestion.amount) : "");
  if (!lead) return null;
  const save = () =>
    void update(lead.id, { status: "converted", amount: Number(draft) || null, currency: suggestion?.currency ?? "USD" }).then((r) => {
      if (r.ok) onDismiss();
      else toast.error(r.error);
    });
  return (
    <div style={{ padding: "0 20px 8px" }}>
      {amountStep || editing ? (
        <Alert
          className="!items-center"
          icon={CircleDollarSign}
          title="Monto de la venta"
          actions={
            <>
              <input aria-label="Monto de la venta" autoFocus inputMode="decimal" value={draft} onChange={(e) => setDraft(e.target.value)} className="tf-panel-num" />
              <span className="body" style={{ color: "var(--text-2)" }}>{suggestion?.currency ?? "USD"}</span>
              <Button variant="success" onClick={save}>Guardar</Button>
            </>
          }
        />
      ) : (
        <Alert
          className="!items-center"
          icon={CircleDollarSign}
          title="¿Ya reservó?"
          actions={
            <>
              <Button variant="ghost" onClick={onDismiss}>Todavía no</Button>
              <Button variant="success" onClick={() => setAmountStep(true)}>
                Marcar reservado
              </Button>
            </>
          }
        >
          {reason}
        </Alert>
      )}
    </div>
  );
}
