"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import type { ConversationLead } from "@/hooks/useLeads";
import LeadDrawer from "./LeadDrawer";
import { STAGE_COLOR } from "./leadMeta";
import { IdCard } from "lucide-react";
import { Button } from "@/components/ui/tourfy";
import { track } from "@/lib/usage/client";

// Boton "Ficha" del encabezado del chat: abre la ficha del cliente que llena
// la IA, sin salir de la conversacion. Con el panel fijo (flag leadPanel) solo
// se ve en pantallas donde el panel no entra.
export default function ConversationLeadButton({
  lead,
  update,
  refresh,
  className = "",
}: ConversationLead & { className?: string }) {
  const t = useTranslations("dashboard.leads");
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
          track("lead_panel_toggle");
        }}
        icon={IdCard}
        disabled={lead === undefined}
        title={t("fichaTitle")}
        aria-label={t("fichaButton")}
        className={`tf-btn-collapse ${className ?? ""}`}
      >
        <span className="tf-btn-label">
          {lead && <span className="tf-chip-dot" style={{ background: STAGE_COLOR[lead.status] }} aria-hidden="true" />}
          {t("fichaButton")}
        </span>
      </Button>
      <LeadDrawer lead={lead ?? null} open={open} onClose={close} onUpdate={update} onRefresh={refresh} showConversationLink={false} />
    </>
  );
}
