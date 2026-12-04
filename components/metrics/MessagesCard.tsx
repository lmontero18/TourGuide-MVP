"use client";

import { useTranslations } from "next-intl";
import type { OrgMetrics } from "@/types";

interface MessagesCardProps {
  messages: OrgMetrics["messages"];
}

export default function MessagesCard({ messages }: MessagesCardProps) {
  const t = useTranslations("dashboard.metrics.messages");
  const rows = [
    { key: "client", count: messages.client, color: "bg-[var(--chart-2)]" },
    { key: "bot", count: messages.bot, color: "bg-[var(--chart-1)]" },
    { key: "agent", count: messages.agent, color: "bg-green-500" },
  ] as const;
  const total = Math.max(1, messages.client + messages.bot + messages.agent);

  return (
    <div className="tf-card tf-card-pad">
      <div className="mb-4">
        <h3 className="tf-card-title">{t("title")}</h3>
        <p className="text-xs text-slate-400 mt-0.5">{t("sub")}</p>
      </div>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center gap-4">
            <span className="text-xs font-medium text-slate-500 w-20 shrink-0">{t(row.key)}</span>
            <div className="flex-1 h-3 rounded-full bg-slate-100 overflow-hidden">
              <div className={`h-full rounded-full ${row.color} transition-all duration-700`} style={{ width: `${(row.count / total) * 100}%` }} />
            </div>
            <span className="text-xs font-bold text-navy-900 w-10 text-right">{row.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
