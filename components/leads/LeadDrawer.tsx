"use client";

import { useEffect } from "react";
import type { LeadPatch, LeadWithContact } from "@/hooks/useLeads";
import { LeadSidePanel } from "./ConversationLeadPanel";

interface LeadDrawerProps {
  lead: LeadWithContact | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (id: string, patch: LeadPatch) => Promise<{ ok: true } | { ok: false; error: string }>;
  onRefresh: (id: string) => Promise<boolean>;
  showConversationLink?: boolean;
  focusAmount?: boolean;
}

// Ficha del cliente encima del tablero de leads (y del boton Ficha del chat en
// pantallas angostas): la misma ficha que la del chat, a 400 px con fondo.
export default function LeadDrawer({ lead, open, onClose, onUpdate, onRefresh, showConversationLink, focusAmount }: LeadDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !lead) return null;
  return (
    <>
      <div aria-hidden="true" onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 30, background: "var(--overlay)" }} />
      <div className="tf-drawer">
        <LeadSidePanel
          key={lead.id}
          lead={lead}
          update={onUpdate}
          refresh={onRefresh}
          contactName={lead.contact?.name ?? null}
          contactPhone={lead.contact?.phone ?? ""}
          onClose={onClose}
          conversationHref={showConversationLink && lead.conversation_id ? `/conversations/${lead.conversation_id}` : null}
          focusAmount={focusAmount}
          style={{ width: "100%", borderRadius: 0, borderWidth: "0 0 0 1px", overflow: "auto" }}
        />
      </div>
    </>
  );
}
