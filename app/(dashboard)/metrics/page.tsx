"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Activity, Clock, Download, Lock, MessageSquare, Timer, UserCheck, UserPlus } from "lucide-react";
import { Alert, Button, Icon, PageHeader, SelectField, Tabs } from "@/components/ui/tourfy";
import MetricCard from "@/components/metrics/MetricCard";
import ActivityChart from "@/components/metrics/ActivityChart";
import AfterHoursCard from "@/components/metrics/AfterHoursCard";
import MessagesCard from "@/components/metrics/MessagesCard";
import UsageCard from "@/components/metrics/UsageCard";
import { useMetrics } from "@/hooks/useMetrics";
import { useMonthlyUsage } from "@/hooks/useMonthlyUsage";
import type { MetricsPeriod } from "@/types";
import MetricsSkeleton from "@/components/skeletons/MetricsSkeleton";
import TemplatesCard from "@/components/metrics/TemplatesCard";
import { downloadCsv } from "@/lib/csv";
import TeamMetrics from "@/components/metrics/TeamMetrics";
import BusinessMetrics from "@/components/metrics/BusinessMetrics";
import BotOverview from "@/components/metrics/BotOverview";
import { useBusinessMetrics } from "@/hooks/useBusinessMetrics";
import { useTeamMetrics } from "@/hooks/useTeamMetrics";
import { useChannelMetrics } from "@/hooks/useChannelMetrics";
import { useCountryMetrics } from "@/hooks/useCountryMetrics";
import { useAuth } from "@/hooks/useAuth";
import { hasFeature, hasProFeature, hasWebChat } from "@/lib/features";
import { ProLockFor } from "@/components/plans/ProGate";
import { track } from "@/lib/usage/client";

const ROLLING: MetricsPeriod[] = ["7d", "30d", "90d"];

// Este mes + los 5 anteriores como meses calendario ("month:YYYY-MM").
function recentMonths(): string[] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}


// % vs período anterior. Sin base (prev = 0) no hay % que mostrar.
function delta(cur: number, prev: number): { change?: string; positive?: boolean } {
  if (prev === 0) return {};
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { change: `${pct}%`, positive: pct >= 0 };
}

function formatSeconds(seconds: number | null): string {
  if (seconds === null) return "—";
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const min = Math.floor(seconds / 60);
  const sec = Math.round(seconds % 60);
  return sec ? `${min} min ${sec} s` : `${min} min`;
}

export default function MetricsPage() {
  const t = useTranslations("dashboard.metrics");
  const locale = useLocale();
  const months = recentMonths();
  const [period, setPeriod] = useState<MetricsPeriod>("7d");
  const monthLabel = (m: string) =>
    new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-15T12:00:00Z`));
  const { data, loading, error } = useMetrics(period);
  const { usage, history } = useMonthlyUsage();
  // Pestañas Negocio y Equipo: admins y el owner (dueño).
  const { featureFlags, role } = useAuth();
  const tLock = useTranslations("dashboard.proLock");
  const showTeam = hasFeature(featureFlags, "teamMetrics") && (role === "admin" || role === "owner");
  // Pro (CODE-204): Negocio, ventas por persona y CSV. Starter ve el bot y las
  // conversaciones por persona; Negocio muestra el candado. La DB tambien lo
  // corta (get_business_metrics / get_team_metrics).
  const pro = hasProFeature(featureFlags, "businessMetrics");
  const [tab, setTab] = useState<"business" | "team" | "bot" | null>(null);
  // Starter abre en Bot, no en el candado.
  const activeTab = showTeam ? tab ?? (pro ? "business" : "bot") : "bot";
  // Flag metricsV2: las tres pestañas con el diseño nuevo. Equipo tambien
  // muestra quien espera, que viene de Negocio.
  const v2 = hasFeature(featureFlags, "metricsV2");
  const business = useBusinessMetrics(period, showTeam && pro && (activeTab === "business" || (v2 && activeTab === "team")));
  const countries = useCountryMetrics(period, showTeam && pro && v2 && activeTab === "business");
  const withChannels = hasWebChat(featureFlags);
  const channels = useChannelMetrics(period, withChannels && showTeam && v2 && activeTab === "business");
  const team = useTeamMetrics(period, showTeam && (activeTab === "team" || (pro && activeTab === "business")), hasFeature(featureFlags, "attendantLock"));

  const active = data?.active_conversations ?? 0;
  // En el modelo de Tourfy el bot prepara al cliente y el agente cierra: la
  // metrica es que parte de las respuestas dio el bot, no "conversaciones sin
  // agente" (que da ~0% aunque el bot haga casi todo).
  const botReplies = data?.messages.bot ?? 0;
  const allReplies = botReplies + (data?.messages.agent ?? 0);
  const botShare = allReplies > 0 ? `${Math.round((botReplies / allReplies) * 100)}%` : "—";
  const isEmpty = !!data && active === 0 && data.new_contacts === 0;
  const placeholder = loading && !data;

  function exportCsv() {
    if (!data) return;
    const label = period.startsWith("month:") ? monthLabel(period.slice(6)) : t(`period.${period}`);
    const csv = [
      [t("csv.period"), label],
      [t("cards.activeConversations"), data.active_conversations],
      [t("cards.newContacts"), data.new_contacts],
      [t("csv.clientMessages"), data.messages.client],
      [t("csv.botMessages"), data.messages.bot],
      [t("csv.agentMessages"), data.messages.agent],
      [t("cards.readyToClose"), data.handoff_events],
      [t("csv.botResponseSeconds"), Math.round(data.response_time.median_seconds ?? 0)],
      [t("csv.teamPickupSeconds"), Math.round(data.pickup.median_seconds ?? 0)],
      [t("csv.afterHoursConversations"), data.after_hours.conversations],
      [],
      [t("csv.date"), t("csv.conversations")],
      ...data.daily.map((d) => [d.date, d.conversations]),
    ];
    downloadCsv(`${t("csv.filename")}-${period.replace("month:", "")}.csv`, csv);
  }

  return (
    <div className="tf-page">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <>
            <SelectField label={t("periodLabel")} hideLabel value={period} onChange={(e) => setPeriod(e.target.value as MetricsPeriod)} style={{ width: 200 }}>
              <optgroup label={t("periodGroups.months")}>
                {months.map((m, i) => (
                  <option key={m} value={`month:${m}`}>
                    {i === 0 ? t("period.thisMonth") : i === 1 ? t("period.lastMonth") : monthLabel(m)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t("periodGroups.rolling")}>
                {ROLLING.map((p) => (
                  <option key={p} value={p}>{t(`period.${p}`)}</option>
                ))}
              </optgroup>
            </SelectField>
            <Button icon={pro ? Download : Lock} onClick={exportCsv} disabled={!pro || !data || activeTab !== "bot"} title={pro ? undefined : tLock("exportLocked")}>
              {t("export")}
            </Button>
          </>
        }
      />

      {showTeam && (
        <Tabs
          label={t("title")}
          value={activeTab}
          onChange={(k) => {
            setTab(k);
            track("metrics_tab", { tab: k });
          }}
          items={(["business", "team", "bot"] as const).map((k) => ({
            key: k,
            label: k === "business" && !pro ? <>{t(`tabs.${k}`)} <Icon icon={Lock} small /></> : t(`tabs.${k}`),
          }))}
        />
      )}

      {activeTab === "business" && !pro ? (
        <ProLockFor feature="businessMetrics" />
      ) : activeTab === "business" ? (
        <div className="tf-page-body" style={{ opacity: business.loading && business.data ? 0.6 : undefined }}>
          {business.error ? (
            <Alert tone="error" title={t("loadError")} />
          ) : business.data ? (
            <BusinessMetrics data={business.data} team={team.data} linkConversations={role !== "owner"} v2={v2} countries={countries.error ? [] : countries.data} channels={withChannels && !channels.error ? channels.data : undefined} />
          ) : (
            <MetricsSkeleton variant="business" />
          )}
        </div>
      ) : activeTab === "team" ? (
        <div className="tf-page-body" style={{ opacity: team.loading && team.data ? 0.6 : undefined }}>
          {team.error ? (
            <Alert tone="error" title={t("loadError")} />
          ) : team.data ? (
            <TeamMetrics data={team.data} showSales={pro} v2={v2} business={business.data} linkConversations={role !== "owner"} />
          ) : (
            <MetricsSkeleton variant="team" />
          )}
        </div>
      ) : (
      <div className="tf-page-body" style={{ opacity: loading && !placeholder ? 0.6 : undefined }}>
        {placeholder ? <MetricsSkeleton variant="bot" /> : (<>
        {error && (
          <Alert tone="error" title={t("loadError")} />
        )}
        {isEmpty && (
          <Alert tone="info" title={t("empty")} />
        )}
        {v2 ? (data && <BotOverview data={data} usage={usage ?? null} history={history} />) : (<>

        {/* Top metric cards */}
        <div className="tf-g3">
          <MetricCard
            label={t("cards.activeConversations")}
            hint={t("cards.activeConversationsHint")}
            value={placeholder ? "—" : active}
            {...(data ? delta(active, data.active_conversations_prev) : {})}
            note={data && data.active_conversations_prev === 0 && active > 0 ? t("noChange") : undefined}
            icon={MessageSquare}
          />
          <MetricCard
            label={t("cards.newContacts")}
            hint={t("cards.newContactsHint")}
            value={placeholder ? "—" : data?.new_contacts ?? 0}
            {...(data ? delta(data.new_contacts, data.new_contacts_prev) : {})}
            note={data && data.new_contacts_prev === 0 && data.new_contacts > 0 ? t("noChange") : undefined}
            icon={UserPlus}
          />
          <MetricCard
            label={t("cards.responseTime")}
            hint={t("cards.responseTimeHint")}
            value={formatSeconds(data?.response_time.median_seconds ?? null)}
            icon={Clock}
          />
          <MetricCard
            label={t("cards.botReplies")}
            hint={t("cards.botRepliesHint")}
            value={placeholder ? "—" : botShare}
            note={data && allReplies > 0 ? t("cards.botRepliesNote", { bot: botReplies, total: allReplies }) : undefined}
            icon={Activity}
          />
          <MetricCard
            label={t("cards.readyToClose")}
            hint={t("cards.readyToCloseHint")}
            value={placeholder ? "—" : data?.handoff_events ?? 0}
            note={data && data.handoff_events === 0 ? t("cards.eventsSince") : undefined}
            icon={UserCheck}
          />
          <MetricCard
            label={t("cards.teamPickup")}
            hint={t("cards.teamPickupHint")}
            value={formatSeconds(data?.pickup.median_seconds ?? null)}
            note={data && data.pickup.samples === 0 ? t("cards.eventsSince") : undefined}
            icon={Timer}
          />
        </div>

        {/* Charts row */}
        {data && (
          <div className="tf-g2">
            <ActivityChart daily={data.daily} />
            <AfterHoursCard afterHours={data.after_hours} />
          </div>
        )}

        {(data || usage) && (
          <div className="tf-g2">
            {usage && <UsageCard usage={usage} history={history} />}
            {data && <MessagesCard messages={data.messages} />}
          </div>
        )}

        <TemplatesCard />
        </>)}
        </>)}
      </div>
      )}
    </div>
  );
}
