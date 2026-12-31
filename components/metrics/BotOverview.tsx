"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Moon, MessageSquare, UserCheck, UserPlus } from "lucide-react";
import { Alert, Card } from "@/components/ui/tourfy";
import MetricCard from "./MetricCard";
import { currentMonth, templateStats, useTemplateHistory } from "@/hooks/useTemplateHistory";
import type { MonthlyUsage, MonthlyUsagePoint, OrgMetrics } from "@/types";

// Meta: 1.000 mensajes de servicio gratis por mes por numero (CODE-173).
const FREE_TIER = 1000;
const WARN_AT = 0.8;
const WHATSAPP_MANAGER_URL = "https://business.facebook.com/wa/manage/home/";
const MAX_LABELS = 8;

function delta(cur: number, prev: number): { change?: string; positive?: boolean } {
  if (prev === 0) return {};
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { change: `${pct}%`, positive: pct >= 0 };
}

function seconds(value: number | null): string {
  if (value === null) return "—";
  if (value < 60) return `${Math.round(value)} s`;
  const min = Math.floor(value / 60);
  const sec = Math.round(value % 60);
  if (min >= 60) return `${Math.floor(min / 60)} h ${min % 60} min`;
  return sec ? `${min} min ${sec} s` : `${min} min`;
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <h2 className="label" style={{ margin: 0, color: "var(--text-2)" }}>{title}</h2>
      {children}
    </section>
  );
}

interface BotOverviewProps {
  data: OrgMetrics;
  usage: MonthlyUsage | null;
  history?: MonthlyUsagePoint[] | null;
}

// Pestaña Bot de Metricas con el diseño nuevo (flag metricsV2): resumen,
// actividad, bot y equipo, y lo que cuesta WhatsApp este mes.
export default function BotOverview({ data, usage, history }: BotOverviewProps) {
  const t = useTranslations("dashboard.metrics");
  const v = useTranslations("dashboard.metrics.v2");
  const tAh = useTranslations("dashboard.metrics.afterHours");
  const tTpl = useTranslations("dashboard.templates.history");
  const tCat = useTranslations("dashboard.templates.category");
  const locale = useLocale();
  const { data: tplRows } = useTemplateHistory(currentMonth());
  const tpl = useMemo(() => templateStats(tplRows ?? [], tTpl("unknownAgent")), [tplRows, tTpl]);

  const before = (n: number) => v("before", { value: n });
  const { bot, agent, client } = data.messages;
  const replies = bot + agent;
  const botPct = replies > 0 ? Math.round((bot / replies) * 100) : 0;
  const botTime = data.response_time.median_seconds;
  const teamTime = data.pickup.median_seconds;
  const maxTime = Math.max(1, botTime ?? 0, teamTime ?? 0);

  // Actividad: con 30/90 barras no entran todos los nombres de dia.
  const daily = data.daily;
  const maxDay = Math.max(1, ...daily.map((d) => d.conversations));
  const labelEvery = Math.max(1, Math.ceil(daily.length / MAX_LABELS));
  const fmtDay = new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...(daily.length <= 7 ? { weekday: "short" } : { day: "numeric", month: "short" }) });

  const ratio = usage ? usage.sent / FREE_TIER : 0;
  const usageState = ratio >= 1 ? "over" : ratio >= WARN_AT ? "warn" : "ok";
  const month = (m: string) => new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(new Date(`${m}-15T12:00:00Z`));

  return (
    <>
      <Group title={v("summary")}>
        <div className="tf-g4">
          <MetricCard icon={MessageSquare} label={v("conversations")} hint={t("cards.activeConversationsHint")} value={data.active_conversations} {...delta(data.active_conversations, data.active_conversations_prev)} foot={before(data.active_conversations_prev)} />
          <MetricCard icon={UserPlus} label={t("cards.newContacts")} hint={t("cards.newContactsHint")} value={data.new_contacts} {...delta(data.new_contacts, data.new_contacts_prev)} foot={before(data.new_contacts_prev)} />
          <MetricCard icon={UserCheck} label={v("readyToClose")} hint={t("cards.readyToCloseHint")} value={data.handoff_events} foot={v("readyToCloseFoot")} />
          <MetricCard icon={Moon} label={tAh("title")} hint={tAh("sub")} value={data.after_hours.conversations} foot={v("afterHoursFoot", { count: data.after_hours.messages })} />
        </div>
      </Group>

      <Group title={v("activity")}>
        <div className="tf-g2 tf-g2--wide">
          <Card title={t("chart.title")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className={`tf-days-chart${daily.length > 30 ? " is-dense" : ""}`}>
              {daily.map((day, i) => {
                const label = fmtDay.format(new Date(`${day.date}T12:00:00Z`));
                return (
                  <div key={day.date} className="tf-days-col" title={`${label}: ${day.conversations}`}>
                    {daily.length <= 14 && <span className="caption tf-num">{day.conversations > 0 ? day.conversations : ""}</span>}
                    <span className="tf-days-bar"><i style={{ height: `${(day.conversations / maxDay) * 100}%` }} /></span>
                    <span className="caption tf-days-label">{i % labelEvery === 0 ? label : ""}</span>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card title={tAh("title")} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <dl className="tf-dl" style={{ gridTemplateColumns: "1fr auto" }}>
              <dt>{tAh("slotEvening")}</dt><dd className="tf-num tf-strong">{data.after_hours.evening}</dd>
              <dt>{tAh("slotNight")}</dt><dd className="tf-num tf-strong">{data.after_hours.night}</dd>
              <dt>{tAh("slotWeekend")}</dt><dd className="tf-num tf-strong">{data.after_hours.weekend}</dd>
            </dl>
            <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{tAh("sub")}</p>
          </Card>
        </div>
      </Group>

      <Group title={v("botAndTeam")}>
        <div className="tf-g2">
          <Card title={v("whoReplied")} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="tf-split" aria-hidden="true">
              {replies > 0 ? (
                <>
                  {bot > 0 && <i style={{ flexGrow: bot, background: "var(--chart-1)" }} />}
                  {agent > 0 && <i style={{ flexGrow: agent, background: "var(--stage-reservado)" }} />}
                </>
              ) : (
                <i style={{ flexGrow: 1, background: "var(--surface-4)" }} />
              )}
            </div>
            <div className="caption" style={{ display: "flex", justifyContent: "space-between", gap: 8, color: "var(--text-2)" }}>
              <span className="tf-row" style={{ gap: 6 }}><span className="tf-chip-dot" style={{ background: "var(--chart-1)" }} aria-hidden="true" />{v("botShare", { count: bot, pct: botPct })}</span>
              <span className="tf-row" style={{ gap: 6 }}><span className="tf-chip-dot" style={{ background: "var(--stage-reservado)" }} aria-hidden="true" />{v("agentShare", { count: agent, pct: replies > 0 ? 100 - botPct : 0 })}</span>
            </div>
            <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{v("clientMessages", { count: client })}</p>
          </Card>
          <Card title={v("responseTime")} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              { key: "bot", label: v("bot"), value: botTime, hint: t("cards.responseTimeHint"), color: "var(--chart-1)" },
              { key: "team", label: v("team"), value: teamTime, hint: t("cards.teamPickupHint"), color: "var(--stage-reservado)" },
            ].map((row) => (
              <div key={row.key} className="tf-time-row" title={row.hint}>
                <span className="body">{row.label}</span>
                <span className="tf-funnel-track"><span className="tf-funnel-fill" style={{ display: "block", width: `${row.value === null ? 0 : Math.max(2, (row.value / maxTime) * 100)}%`, background: row.color }} /></span>
                <span className="tf-num tf-strong" style={{ textAlign: "right" }}>{seconds(row.value)}</span>
              </div>
            ))}
            <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{v("responseNote")}</p>
          </Card>
        </div>
      </Group>

      <Group title={v("costs")}>
        <Card style={{ display: "flex", flexDirection: "column", gap: 16 }} padded>
          <div className="tf-costs">
            <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
              <p className="body" style={{ margin: 0 }}>
                <b className="tf-num" style={{ fontSize: 24, lineHeight: "28px", marginRight: 6 }}>{usage ? usage.sent.toLocaleString(locale) : "—"}</b>
                {v("ofFree", { free: FREE_TIER.toLocaleString(locale) })}
              </p>
              <span className="tf-funnel-track" aria-hidden="true">
                <span className="tf-funnel-fill" style={{ display: "block", width: `${Math.min(ratio, 1) * 100}%`, background: usageState === "ok" ? "var(--stage-reservado)" : usageState === "warn" ? "var(--warning)" : "var(--danger)" }} />
              </span>
              {history && history.length > 0 && (
                <p className="caption" style={{ margin: 0, display: "flex", flexWrap: "wrap", gap: "4px 14px", color: "var(--text-3)" }}>
                  {history.map((h, i) => (
                    <span key={h.month} className="tf-num" style={i === history.length - 1 ? { color: "var(--text)", fontWeight: 600 } : h.sent > FREE_TIER ? { color: "var(--danger-text)" } : undefined}>
                      <span style={{ textTransform: "capitalize" }}>{month(h.month)}</span> {h.sent.toLocaleString(locale)}
                    </span>
                  ))}
                </p>
              )}
            </div>
            <div className="tf-costs-side">
              <p className="body" style={{ margin: 0 }}>
                <b className="tf-num" style={{ fontSize: 24, lineHeight: "28px", marginRight: 6 }}>{tplRows ? tpl.sent : "—"}</b>
                {v("templates", { count: tpl.sent })}
              </p>
              <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>
                {tCat("MARKETING")} {tpl.byCategory.MARKETING} · {tCat("UTILITY")} {tpl.byCategory.UTILITY} · {tTpl("failed")}{" "}
                <span style={tpl.failed ? { color: "var(--danger-text)", fontWeight: 600 } : undefined}>{tpl.failed}</span>
              </p>
              <Link href="/templates?tab=meta#history" className="caption" style={{ color: "var(--accent-text, var(--text))", textDecoration: "underline" }}>{tTpl("seeHistory")}</Link>
            </div>
          </div>
          {usageState !== "ok" && usage && (
            <Alert tone={usageState === "over" ? "error" : "warning"}>
              {usageState === "over" ? t("usage.over", { count: (usage.sent - FREE_TIER).toLocaleString(locale) }) : t("usage.warn")}{" "}
              <a href={WHATSAPP_MANAGER_URL} target="_blank" rel="noopener noreferrer" style={{ color: "inherit", fontWeight: 600 }}>{t("usage.checkPayment")}</a>
            </Alert>
          )}
          <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{v("costsNote")}</p>
        </Card>
      </Group>
    </>
  );
}
