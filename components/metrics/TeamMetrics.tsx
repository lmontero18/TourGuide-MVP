"use client";

import { useLocale, useTranslations } from "next-intl";
import MetricCard from "./MetricCard";
import { Avatar, Table } from "@/components/ui/tourfy";
import { formatMoney, timeAgo } from "@/components/leads/leadMeta";
import type { TeamMetrics as TeamMetricsData } from "@/types";
import { ProLockFor } from "@/components/plans/ProGate";

// "8 min", "1 h 20 min", "<1 min". Sin respuestas en el periodo: "—".
function formatMinutes(minutes: number | null, t: (key: "lessThanMinute") => string): string {
  if (minutes === null) return "—";
  if (minutes < 1) return t("lessThanMinute");
  const total = Math.round(minutes);
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

// {"USD": 1200, "CRC": 50000} → "US$1,200 · ₡50,000". Sin montos: "—".
function formatAmounts(amounts: Record<string, number>, locale: string): string {
  const entries = Object.entries(amounts).filter(([, v]) => v > 0);
  if (!entries.length) return "—";
  return entries.map(([currency, value]) => formatMoney(value, currency, locale)).join(" · ");
}

function initials(name: string) {
  const clean = name.includes("@") ? name.split("@")[0] : name;
  return clean.split(/[\s._-]+/).filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

// Pestaña Equipo de Metricas: como le va a cada persona. La ven los admins y
// el owner (dueño). showSales = Pro: en Starter no hay ventas ni leads por
// persona (la DB tampoco los manda) y va el candado (CODE-204).
export default function TeamMetrics({ data, showSales }: { data: TeamMetricsData; showSales: boolean }) {
  const t = useTranslations("dashboard.metrics.team");
  const locale = useLocale();
  const { team, members } = data;
  const unanswered = members.reduce((sum, m) => sum + m.unanswered, 0);
  // Los que no hicieron nada en el periodo van al final, atenuados.
  const sorted = [...members].sort((a, b) => b.chats - a.chats || (b.sales ?? 0) - (a.sales ?? 0) || a.name.localeCompare(b.name));

  return (
    <>
      <div className={showSales ? "tf-g4" : "tf-g2"}>
        <MetricCard label={t("cards.response")} hint={t("cards.responseHint")} value={formatMinutes(team.response_minutes, t)} />
        <MetricCard label={t("cards.unanswered")} hint={t("cards.unansweredHint")} value={unanswered} />
        {showSales && <MetricCard label={t("cards.sales")} hint={t("cards.salesHint")} value={team.sales ?? 0} />}
        {showSales && <MetricCard label={t("cards.sold")} hint={t("cards.soldHint")} value={formatAmounts(team.sales_amount ?? {}, locale)} />}
      </div>

      <Table style={{ minWidth: showSales ? 720 : 480 }}>
        <thead>
          <tr>
            <th>{t("columns.member")}</th>
            <th className="tf-r" title={t("columns.chatsHint")}>{t("columns.chats")}</th>
            <th className="tf-r" title={t("columns.responseHint")}>{t("columns.response")}</th>
            <th className="tf-r" title={t("columns.unansweredHint")}>{t("columns.unanswered")}</th>
            {showSales && (
              <>
                <th className="tf-r" title={t("columns.salesHint")}>{t("columns.sales")}</th>
                <th className="tf-r">{t("columns.sold")}</th>
                <th className="tf-r" title={t("columns.closeRateHint")}>{t("columns.closeRate")}</th>
              </>
            )}
            <th className="tf-r" title={t("columns.lastUsedHint")}>{t("columns.lastUsed")}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((m) => {
            const sales = m.sales ?? 0;
            const idle = m.chats === 0 && sales === 0 && m.unanswered === 0;
            return (
              <tr key={m.id} style={idle ? { color: "var(--text-3)" } : undefined}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Avatar size={32}>{initials(m.name)}</Avatar>
                    <div style={{ minWidth: 0 }}>
                      <p className="tf-strong" style={{ margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</p>
                      <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{t(`roles.${m.role}`)}</p>
                    </div>
                  </div>
                </td>
                <td className="tf-r tf-num">{m.chats}</td>
                <td className="tf-r tf-num" title={m.response_samples ? t("samples", { count: m.response_samples }) : undefined}>
                  {formatMinutes(m.response_minutes, t)}
                </td>
                <td className="tf-r tf-num">
                  {m.unanswered > 0 ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 500, color: "var(--danger-text)" }}>
                      <span className="tf-chip-dot" style={{ background: "var(--danger)" }} aria-hidden="true" />
                      {m.unanswered}
                    </span>
                  ) : (
                    0
                  )}
                </td>
                {showSales && (
                  <>
                    <td className="tf-r tf-num">{sales}</td>
                    <td className="tf-r tf-num">{formatAmounts(m.sales_amount ?? {}, locale)}</td>
                    <td className="tf-r tf-num">{m.leads ? `${Math.round((sales / m.leads) * 100)}%` : "—"}</td>
                  </>
                )}
                <td className="tf-r caption" title={m.last_used ? new Date(m.last_used).toLocaleString(locale) : undefined}>
                  {m.last_used ? timeAgo(m.last_used, locale) : <span style={{ fontWeight: 500, color: "var(--warning-text)" }}>{t("never")}</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      {!showSales && <ProLockFor feature="businessMetrics" variant="inline" copyKey="teamSales" />}

      <div className="caption" style={{ display: "flex", flexDirection: "column", gap: 4, color: "var(--text-3)" }}>
        <p style={{ margin: 0 }}>{t("notes.hours")}</p>
        {showSales && (team.unassigned_sales ?? 0) > 0 && <p style={{ margin: 0 }}>{t("notes.unassigned", { count: team.unassigned_sales ?? 0 })}</p>}
      </div>
    </>
  );
}
