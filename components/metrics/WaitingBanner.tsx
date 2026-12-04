"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Alert } from "@/components/ui/tourfy";
import { timeAgo } from "@/components/leads/leadMeta";
import type { BusinessMetrics } from "@/types";

// Quien espera respuesta del equipo ahora (flag metricsV2). Nadie: banda
// verde. Alguien: aviso con los nombres (link al chat si puede abrirlo).
export default function WaitingBanner({ data, linkConversations }: { data: BusinessMetrics; linkConversations: boolean }) {
  const t = useTranslations("dashboard.metrics.business.waiting");
  const locale = useLocale();
  if (data.waiting_count === 0) return <Alert tone="success">{t("empty")}</Alert>;

  return (
    <Alert tone="warning" title={t("count", { count: data.waiting_count })}>
      <span style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px" }}>
        {data.waiting.map((w) => {
          const label = (
            <>
              {w.name}
              <span style={{ color: "var(--text-3)" }}> · {w.since ? timeAgo(w.since, locale) : ""}{w.assignee ? ` · ${w.assignee}` : ` · ${t("unassigned")}`}</span>
            </>
          );
          return linkConversations ? (
            <Link key={w.conversation_id} href={`/conversations/${w.conversation_id}`} prefetch={false} style={{ color: "inherit" }}>{label}</Link>
          ) : (
            <span key={w.conversation_id}>{label}</span>
          );
        })}
        {data.waiting_count > data.waiting.length && <span>{t("more", { count: data.waiting_count - data.waiting.length })}</span>}
      </span>
    </Alert>
  );
}
