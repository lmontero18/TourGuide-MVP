"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import MetricCard from "./MetricCard";
import { STAGE_COLOR, formatMoney, timeAgo } from "@/components/leads/leadMeta";
import { Banknote, CalendarCheck, Info, MessageSquare, Target } from "lucide-react";
import SalesFunnel from "./SalesFunnel";
import ChannelTable from "./ChannelTable";
import CountryDemand from "./CountryDemand";
import type { CountryStat } from "@/hooks/useCountryMetrics";
import type { ChannelStat } from "@/lib/metrics/channels";
import TourDemand from "./TourDemand";
import WaitingBanner from "./WaitingBanner";
import { Alert, Badge, Card, Funnel, Icon, type FunnelStep } from "@/components/ui/tourfy";
import type { BusinessMetrics as BusinessData, LeadStatus, SalesSummary, TeamMetrics } from "@/types";

interface BusinessMetricsProps {
  data: BusinessData;
  team: TeamMetrics | null;
  // El owner (dueño) no abre conversaciones: la lista de espera no es link.
  linkConversations: boolean;
  // Flag metricsV2: embudo centrado, tours con barras de reserva/consulta y
  // la atencion del equipo en una sola tarjeta.
  v2?: boolean;
  // Consultas por pais del numero (useCountryMetrics). null = cargando.
  countries?: CountryStat[] | null;
  // Consultas por canal (flag webChat). Sin el flag, undefined: no sale.
  channels?: ChannelStat[] | null;
}

const FUNNEL: LeadStatus[] = ["new", "contacted", "qualified", "converted"];

// % vs periodo anterior. Sin base no hay % que mostrar.
function delta(cur: number, prev: number): { change?: string; positive?: boolean } {
  if (prev === 0) return {};
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { change: `${pct}%`, positive: pct >= 0 };
}

function amounts(sales: SalesSummary, locale: string): string {
  const entries = Object.entries(sales.amount).filter(([, v]) => v > 0);
  if (!entries.length) return "—";
  return entries.map(([currency, value]) => formatMoney(value, currency, locale)).join(" · ");
}

// Con una sola moneda en los dos periodos se puede comparar el monto.
function amountDelta(cur: SalesSummary, prev: SalesSummary) {
  const [a] = Object.entries(cur.amount);
  const [b] = Object.entries(prev.amount);
  if (Object.keys(cur.amount).length !== 1 || Object.keys(prev.amount).length !== 1 || a[0] !== b[0]) return {};
  return delta(a[1], b[1]);
}

function minutes(value: number | null, lessThanMinute: string): string {
  if (value === null) return "—";
  if (value < 1) return lessThanMinute;
  const total = Math.round(value);
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

// Vista Negocio de Metricas (flag teamMetrics): lo que el dueño mira primero.
// Ventas, consultas, embudo, tours mas pedidos, quien espera y como atiende el
// equipo.
export default function BusinessMetrics({ data, team, linkConversations, v2, countries, channels }: BusinessMetricsProps) {
  const t = useTranslations("dashboard.metrics.business");
  const locale = useLocale();
  const conversion = data.leads > 0 ? `${Math.round((data.funnel.converted / data.leads) * 100)}%` : "—";
  const maxTour = Math.max(1, ...data.top_tours.map((x) => x.leads));

  const rowStyle = { padding: "8px 0", justifyContent: "space-between", color: "var(--text)", textDecoration: "none" } as const;
  // Acumulado: cada paso cuenta las consultas que llegaron hasta ahi o mas
  // lejos (las perdidas solo cuentan como consulta).
  const counts = FUNNEL.map((_, i) => (i === 0 ? data.leads : FUNNEL.slice(i).reduce((sum, k) => sum + (data.funnel[k] ?? 0), 0)));
  const steps: FunnelStep[] = FUNNEL.map((step, i) => ({
    key: step,
    name: t(`funnel.steps.${step}`),
    color: STAGE_COLOR[step],
    value: counts[i],
    // Contra el paso anterior (como dice la nota debajo del embudo).
    pct: i > 0 && counts[i - 1] > 0 ? Math.round((counts[i] / counts[i - 1]) * 100) : undefined,
  }));

  if (v2) {
    const prev = (n: number) => t("kpi.before", { value: n });
    return (
      <>
        <div className="tf-g4 tf-g4--lead">
          <MetricCard primary icon={Banknote} label={t("kpi.sold")} hint={t("kpi.soldHint")} value={amounts(data.sales, locale)} {...amountDelta(data.sales, data.sales_prev)} foot={t("kpi.before", { value: amounts(data.sales_prev, locale) })} />
          <MetricCard icon={CalendarCheck} label={t("kpi.bookings")} hint={t("kpi.bookingsHint")} value={data.sales.count} {...delta(data.sales.count, data.sales_prev.count)} foot={prev(data.sales_prev.count)} />
          <MetricCard icon={MessageSquare} label={t("kpi.leads")} hint={t("kpi.leadsHint")} value={data.leads} {...delta(data.leads, data.leads_prev)} foot={prev(data.leads_prev)} />
          <MetricCard icon={Target} label={t("kpi.conversion")} hint={t("kpi.conversionHint")} value={conversion} foot={data.leads > 0 ? t("kpi.conversionNote", { sales: data.funnel.converted, leads: data.leads }) : undefined} />
        </div>
        <p className="caption tf-row" style={{ margin: 0, gap: 6, color: "var(--text-3)" }}>
          <Icon icon={Info} small />
          {t("salesNoteShort")}
        </p>

        <div className="tf-g2">
          <Card title={t("funnel.title")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <SalesFunnel data={data} />
          </Card>
          <Card title={t("tours.title")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <TourDemand tours={data.top_tours} />
          </Card>
        </div>

        {channels !== undefined && (
          <Card title={t("channels.title")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {channels ? <ChannelTable channels={channels} /> : <div className="tf-skel" style={{ height: 96 }} aria-hidden />}
          </Card>
        )}

        <Card title={t("countries.title")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <p className="caption" style={{ margin: "-8px 0 0", color: "var(--text-3)" }}>{t("countries.sub")}</p>
          {countries ? <CountryDemand countries={countries} unknownLabel={t("countries.unknown")} /> : <div className="tf-skel" style={{ height: 96 }} aria-hidden />}
        </Card>

        <Card title={t("care.title")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <WaitingBanner data={data} linkConversations={linkConversations} />
          {team ? (
            <div className="tf-g3">
              <div className="tf-stat">
                <span className="caption" title={t("care.responseHint")}>{t("care.response")}</span>
                <b className="tf-num">{minutes(team.team.response_minutes, t("care.lessThanMinute"))}</b>
              </div>
              <div className="tf-stat">
                <span className="caption" title={t("care.longWaitsHint")}>{t("care.longWaits")}</span>
                <b className="tf-num" style={{ color: team.team.long_waits > 0 ? "var(--danger-text)" : undefined }}>
                  {team.team.long_waits} <small>{t("care.clients", { count: team.team.long_waits })}</small>
                </b>
              </div>
              <div className="tf-stat">
                <span className="caption" title={t("care.handoffsHint")}>{t("care.handoffs")}</span>
                <b className="tf-num" style={{ color: team.team.handoffs_unanswered > 0 ? "var(--danger-text)" : undefined }}>
                  {team.team.handoffs_unanswered} <small>{t("care.ofTotal", { total: team.team.handoffs })}</small>
                </b>
              </div>
            </div>
          ) : (
            <div className="tf-skel" style={{ height: 48 }} aria-hidden />
          )}
          <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{t("care.hoursNote")}</p>
        </Card>
      </>
    );
  }

  return (
    <>
      <div className="tf-g4 tf-g4--lead">
        <MetricCard primary icon={Banknote} label={t("kpi.sold")} hint={t("kpi.soldHint")} value={amounts(data.sales, locale)} {...amountDelta(data.sales, data.sales_prev)} />
        <MetricCard label={t("kpi.bookings")} hint={t("kpi.bookingsHint")} value={data.sales.count} {...delta(data.sales.count, data.sales_prev.count)} />
        <MetricCard label={t("kpi.leads")} hint={t("kpi.leadsHint")} value={data.leads} {...delta(data.leads, data.leads_prev)} />
        <MetricCard
          label={t("kpi.conversion")}
          hint={t("kpi.conversionHint")}
          value={conversion}
          note={data.leads > 0 ? t("kpi.conversionNote", { sales: data.funnel.converted, leads: data.leads }) : undefined}
        />
      </div>

      {/* Lo que cuenta como venta: si el equipo no marca Reservado, no aparece. */}
      <Alert tone="info">{t("salesNote")}</Alert>

      <div className="tf-g2">
        <Card title={t("funnel.title")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Funnel steps={steps} label={t("funnel.title")} />
          <span className="caption" style={{ color: "var(--text-3)" }}>
            {t("funnel.pctNote")}
            {(data.funnel.lost ?? 0) > 0 && <> {t("funnel.lost", { count: data.funnel.lost })}</>}
          </span>
        </Card>

        <Card title={t("tours.title")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {data.top_tours.length === 0 ? (
            <p className="body" style={{ margin: 0, color: "var(--text-3)" }}>{t("tours.empty")}</p>
          ) : (
            <div className="tf-funnel">
              {data.top_tours.map((tour, i) => (
                <div key={tour.name} className="tf-funnel-row tf-funnel-row--tours">
                  <span className="tf-funnel-name" title={tour.name} style={{ fontWeight: 400, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>
                    {tour.name}
                  </span>
                  <div className="tf-funnel-track" aria-hidden="true">
                    <div className="tf-funnel-fill" style={{ width: `${(tour.leads / maxTour) * 100}%`, background: `var(--chart-${(i % 5) + 1})` }} />
                  </div>
                  <span className="tf-funnel-val">
                    {tour.leads}
                    <small>{tour.sales > 0 ? t("tours.sales", { count: tour.sales }) : t("tours.leadsWord", { count: tour.leads })}</small>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="tf-g2">
        <Card title={t("waiting.title")} action={data.waiting_count > 0 ? <Badge attention>{data.waiting_count}</Badge> : undefined} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {data.waiting.length === 0 ? (
            <p className="body" style={{ margin: 0, color: "var(--text-3)" }}>{t("waiting.empty")}</p>
          ) : (
            <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {data.waiting.map((w) => {
                const row = (
                  <>
                    <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                      <span className="tf-chip-dot" style={{ background: "var(--danger)" }} aria-hidden="true" />
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 500 }}>{w.name}</span>
                    </span>
                    <span className="caption" style={{ display: "flex", alignItems: "center", gap: 12, color: "var(--text-2)", flex: "none" }}>
                      {w.since && <span className="tf-num">{timeAgo(w.since, locale)}</span>}
                      <span style={{ width: 112, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "right" }}>{w.assignee ?? t("waiting.unassigned")}</span>
                    </span>
                  </>
                );
                return (
                  <li key={w.conversation_id}>
                    {linkConversations ? (
                      <Link href={`/conversations/${w.conversation_id}`} prefetch={false} className="tf-list-row body" style={rowStyle}>
                        {row}
                      </Link>
                    ) : (
                      <div className="tf-list-row body" style={rowStyle}>{row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {data.waiting_count > data.waiting.length && (
            <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{t("waiting.more", { count: data.waiting_count - data.waiting.length })}</p>
          )}
        </Card>

        <Card title={t("care.title")} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {team ? (
            <>
              <dl className="tf-dl" style={{ gridTemplateColumns: "1fr auto" }}>
                <dt title={t("care.responseHint")}>{t("care.response")}</dt>
                <dd className="tf-num" style={{ fontWeight: 500 }}>{minutes(team.team.response_minutes, t("care.lessThanMinute"))}</dd>
                <dt title={t("care.longWaitsHint")}>{t("care.longWaits")}</dt>
                <dd className="tf-num" style={{ fontWeight: 500, color: team.team.long_waits > 0 ? "var(--danger-text)" : undefined }}>{team.team.long_waits}</dd>
                <dt title={t("care.handoffsHint")}>{t("care.handoffs")}</dt>
                <dd className="tf-num" style={{ fontWeight: 500, color: team.team.handoffs_unanswered > 0 ? "var(--danger-text)" : undefined }}>
                  {t("care.handoffsValue", { unanswered: team.team.handoffs_unanswered, total: team.team.handoffs })}
                </dd>
              </dl>
              <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{t("care.hoursNote")}</p>
            </>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }} aria-hidden>
              {[0, 1, 2].map((i) => <div key={i} className="tf-skel" style={{ height: 16 }} />)}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
