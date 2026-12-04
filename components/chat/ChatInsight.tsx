"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { LeadWithContact } from "@/hooks/useLeads";
import type { ConversationListItem } from "@/hooks/useConversations";
import { cleanText } from "@/lib/leads/emptyValue";
import { isCurrentLead } from "@/components/leads/leadMeta";
import { Sparkles, X } from "lucide-react";
import { Button, Icon } from "@/components/ui/tourfy";

interface ChatInsightProps {
  lead: LeadWithContact | null | undefined;
  item: ConversationListItem | undefined;
  contactName: string | null;
  className?: string;
}

// Desde cuanto sin respuesta vale la pena avisarlo.
const WAIT_NOTICE_MS = 15 * 60_000;

// "Que esta pasando" sobre el cuadro de texto (prueba de diseno, solo usuarios
// preview): el resumen de la IA y, si el cliente espera, hace cuanto.
export default function ChatInsight({ lead, item, contactName, className }: ChatInsightProps) {
  const t = useTranslations("dashboard.inbox.insight");
  const [hidden, setHidden] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const summary = lead && isCurrentLead(lead, item?.lastMessageIso ?? null) ? cleanText(lead.summary) : null;
  const waitingMs =
    item && item.status !== "resolved" && !item.botActive && item.lastRole === "user" && item.lastMessageIso
      ? now - new Date(item.lastMessageIso).getTime()
      : 0;
  const waiting = waitingMs >= WAIT_NOTICE_MS;
  if (hidden || (!summary && !waiting)) return null;

  const min = Math.floor(waitingMs / 60_000);
  const since = min < 60 ? t("minutes", { count: min }) : min < 1440 ? t("hours", { count: Math.floor(min / 60) }) : t("days", { count: Math.floor(min / 1440) });

  return (
    <div className={className} style={{ padding: "0 20px 8px" }}>
      <div className="tf-next" style={{ alignItems: "flex-start" }}>
        <Icon icon={Sparkles} />
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="tf-panel-sec-title">{t("title")}</span>
          {summary && <p className="line-clamp-3" style={{ margin: 0 }}>{summary}</p>}
          {waiting && (
            <p className="label" style={{ margin: 0, color: waitingMs >= 4 * 3_600_000 ? "var(--danger-text)" : "var(--warning-text)" }}>
              {t("waiting", { name: contactName || t("client"), since })}
            </p>
          )}
        </div>
        <Button variant="ghost" size="sm" iconOnly icon={X} onClick={() => setHidden(true)} aria-label={t("hide")} />
      </div>
    </div>
  );
}
