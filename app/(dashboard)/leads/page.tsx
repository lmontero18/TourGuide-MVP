"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useCelebrateSale } from "@/hooks/useCelebrateSale";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowUpDown, Banknote, ChartNoAxesColumn, Check, Columns3, List, ListFilter, MessageSquare, Search, X } from "lucide-react";
import ChannelIcon from "@/components/conversations/ChannelIcon";
import LeadBoard, { LeadList } from "@/components/leads/LeadBoard";
import LeadDrawer from "@/components/leads/LeadDrawer";
import { STAGES, STAGE_KEY, TEMPERATURE, TEMP_KEY, formatMoney } from "@/components/leads/leadMeta";
import { Alert, Badge, Button, EmptyState, Icon, Kpi, PageHeader, Segmented, SearchInput, TEMP_ICON } from "@/components/ui/tourfy";
import { useDismiss } from "@/hooks/useDismiss";
import { useAuth } from "@/hooks/useAuth";
import { useLeads, type LeadWithContact } from "@/hooks/useLeads";
import type { LeadIntent, LeadStatus } from "@/types";
import { LeadBoardSkeleton } from "@/components/skeletons/LeadsSkeleton";
import LeadsExport from "@/components/leads/LeadsExport";
import { ProLockFor } from "@/components/plans/ProGate";
import { hasProFeature } from "@/lib/features";

// Pantalla de Leads y exportacion a CSV: Pro (CODE-203). En Starter se ve el
// candado y no se cargan los leads.
export default function LeadsPage() {
  const t = useTranslations("dashboard.leads");
  const { featureFlags } = useAuth();
  if (!hasProFeature(featureFlags, "leadsBoard")) {
    return (
      <div className="tf-page">
        <PageHeader title={t("title")} description={t("intro")} />
        <ProLockFor feature="leadsBoard" />
      </div>
    );
  }
  return <LeadsBoardPage />;
}

function LeadsBoardPage() {
  const t = useTranslations("dashboard.leads");
  const locale = useLocale();
  const { orgId } = useAuth();
  const { leads, error, update, refresh } = useLeads(orgId);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusAmount, setFocusAmount] = useState(false);
  const [view, setView] = useState<"board" | "list">("board");
  const [temps, setTemps] = useState<Set<LeadIntent>>(() => new Set());
  const [channels, setChannels] = useState<Set<string>>(() => new Set());
  const [stages, setStages] = useState<Set<LeadStatus>>(() => new Set());
  const [sort, setSort] = useState<SortKey>("recent");
  const open = useCallback((id: string) => {
    setFocusAmount(false);
    setSelectedId(id);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!leads || !q) return leads ?? [];
    return leads.filter((l) =>
      [l.contact?.name, l.contact?.phone, l.tour_interest, l.summary].some((v) => v?.toLowerCase().includes(q))
    );
  }, [leads, query]);

  // Resumen del mes en curso (calendario del navegador).
  const kpis = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const inMonth = (iso: string | null) => !!iso && new Date(iso).getTime() >= monthStart;
    const all = leads ?? [];
    const won = all.filter((l) => l.status === "converted" && inMonth(l.closed_at));
    const revenue = new Map<string, number>();
    for (const l of won) if (l.amount != null) revenue.set(l.currency ?? "USD", (revenue.get(l.currency ?? "USD") ?? 0) + l.amount);
    return {
      // Ventas del mes sin monto: no suman en Ingresos.
      missingAmount: won.filter((l) => l.amount == null),
      created: all.filter((l) => inMonth(l.created_at)).length,
      ready: all.filter((l) => l.status === "qualified").length,
      won: won.length,
      hasRevenue: revenue.size > 0,
      revenue: [...revenue.entries()].map(([cur, sum]) => formatMoney(sum, cur, locale)).join(" + ") || formatMoney(0, "USD", locale),
    };
  }, [leads, locale]);

  const selected = leads?.find((l) => l.id === selectedId) ?? null;

  const celebrate = useCelebrateSale();
  const move = useCallback(
    async (id: string, status: LeadStatus) => {
      const lead = leads?.find((l) => l.id === id);
      if (!lead || lead.status === status) return;
      const res = await update(id, { status });
      if (!res.ok) return toast.error(res.error || t("saveError"));
      // Al reservar se pide el monto: abre la ficha con el campo listo.
      if (status === "converted") {
        celebrate();
        setFocusAmount(true);
        setSelectedId(id);
      }
    },
    [leads, update, t, celebrate]
  );

  const close = useCallback(() => {
    setSelectedId(null);
    setFocusAmount(false);
  }, []);

  const shown = useMemo(() => {
    const list = filtered.filter((l) => (temps.size === 0 || (l.intent != null && temps.has(l.intent))) && (stages.size === 0 || stages.has(l.status)) && (channels.size === 0 || channels.has(l.contact?.channel ?? "")));
    const name = (l: LeadWithContact) => (l.contact?.name || l.contact?.phone || "").toLowerCase();
    const sorters: Record<SortKey, (a: LeadWithContact, b: LeadWithContact) => number> = {
      recent: (a, b) => b.updated_at.localeCompare(a.updated_at),
      oldest: (a, b) => a.updated_at.localeCompare(b.updated_at),
      name: (a, b) => name(a).localeCompare(name(b), locale),
      amount: (a, b) => (b.amount ?? -1) - (a.amount ?? -1),
    };
    return [...list].sort(sorters[sort]);
  }, [filtered, temps, stages, channels, sort, locale]);
  const filterCount = temps.size + stages.size + channels.size;
  // Con un solo canal no hay nada que filtrar.
  const hasWeb = useMemo(() => !!leads?.some((l) => l.contact?.channel === "web"), [leads]);

  return (
    <div className="tf-page">
      <PageHeader title={t("title")} description={t("intro")} actions={<LeadsExport />} />

      <div className="tf-g4">
        <Kpi label={t("kpi.created")} icon={MessageSquare} value={leads ? String(kpis.created) : "—"} foot={t("kpi.createdHint")} />
        <Kpi label={t("kpi.ready")} value={leads ? String(kpis.ready) : "—"} foot={t("kpi.readyHint")} />
        <Kpi
          label={t("kpi.won")}
          value={!leads ? "—" : kpis.won > 0 ? String(kpis.won) : undefined}
          foot={kpis.won > 0 ? t("kpi.wonHint") : undefined}
          empty={t("kpi.wonEmpty")}
          action={
            leads && kpis.won === 0 && kpis.ready > 0 ? (
              <Button
                size="sm"
                onClick={() => {
                  setStages(new Set<LeadStatus>(["qualified"]));
                  setView("list");
                }}
              >
                {t("kpi.seeReady", { count: kpis.ready })}
              </Button>
            ) : undefined
          }
        />
        <Kpi
          label={t("kpi.revenue")}
          icon={Banknote}
          value={!leads ? "—" : kpis.hasRevenue ? kpis.revenue : undefined}
          foot={kpis.hasRevenue ? t("kpi.revenueHint") : undefined}
          empty={t("kpi.revenueEmpty")}
        />
      </div>

      {kpis.missingAmount.length > 0 && (
        <Alert
          tone="success"
          title={t("missingAmount", { count: kpis.missingAmount.length })}
          actions={
            <Button
              variant="success"
              size="sm"
              onClick={() => {
                setFocusAmount(true);
                setSelectedId(kpis.missingAmount[0].id);
              }}
            >
              {t("missingAmountCta")}
            </Button>
          }
        >
          {t("missingAmountHint")}
        </Alert>
      )}

      <div className="tf-toolbar">
        <SearchInput label={t("searchLabel")} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} />
        <Segmented
          label={t("view.label")}
          value={view}
          onChange={setView}
          options={[
            { value: "board", label: t("view.board"), icon: Columns3 },
            { value: "list", label: t("view.list"), icon: List },
          ]}
        />
        <FilterMenu temps={temps} stages={stages} onTemps={setTemps} onStages={setStages} channels={hasWeb ? channels : null} onChannels={setChannels} count={filterCount} />
        <SortMenu value={sort} onChange={setSort} />
      </div>

      {error && <Alert tone="error" title={t("loadError")} />}
      {!leads && !error && <LeadBoardSkeleton />}
      {leads && leads.length === 0 && (
        <EmptyState icon={ChartNoAxesColumn} title={t("emptyTitle")}>
          {t("emptySub")}
        </EmptyState>
      )}
      {leads && leads.length > 0 &&
        (view === "board" ? (
          <LeadBoard leads={shown} selectedId={selectedId} onSelect={open} onMove={move} />
        ) : shown.length === 0 ? (
          <EmptyState icon={Search} title={t("noMatches")} />
        ) : (
          <LeadList leads={shown} selectedId={selectedId} onSelect={open} />
        ))}

      <LeadDrawer lead={selected} open={!!selected} onClose={close} onUpdate={update} onRefresh={refresh} showConversationLink focusAmount={focusAmount} />
    </div>
  );
}

type SortKey = "recent" | "oldest" | "name" | "amount";
const SORTS: SortKey[] = ["recent", "oldest", "name", "amount"];
const TEMPS: LeadIntent[] = ["browsing", "quoting", "ready"];

function toggle<T>(set: Set<T>, v: T) {
  const next = new Set(set);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  return next;
}

// Filtrar por temperatura y etapa (en el navegador).
function FilterMenu({ temps, stages, onTemps, onStages, channels, onChannels, count }: { temps: Set<LeadIntent>; stages: Set<LeadStatus>; onTemps: (s: Set<LeadIntent>) => void; onStages: (s: Set<LeadStatus>) => void; channels: Set<string> | null; onChannels: (s: Set<string>) => void; count: number }) {
  const t = useTranslations("dashboard.leads");
  const tChannel = useTranslations("dashboard.inbox.channels");
  const [isOpen, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, isOpen, close);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <Button icon={ListFilter} onClick={() => setOpen((v) => !v)} aria-expanded={isOpen} aria-haspopup="menu">
        {t("filter.button")}
        {count > 0 && <Badge>{count}</Badge>}
      </Button>
      {isOpen && (
        <div role="menu" className="tf-menu tf-menu--sheet" style={{ left: 0, top: "calc(100% + 4px)", minWidth: 220 }}>
          <p className="tf-panel-sec-title" style={{ margin: 0, padding: "4px 8px" }}>{t("filter.temperature")}</p>
          {TEMPS.map((v) => (
            <button key={v} type="button" role="menuitemcheckbox" aria-checked={temps.has(v)} className="tf-menu-item" onClick={() => onTemps(toggle(temps, v))}>
              <span style={{ width: 16, display: "inline-flex", justifyContent: "center", color: `var(--temp-${TEMP_KEY[v]}-text)` }}>
                <Icon icon={TEMP_ICON[TEMP_KEY[v]]} small />
              </span>
              {t(`temperature.${TEMPERATURE[v].key}`)}
              <MenuCheck on={temps.has(v)} />
            </button>
          ))}
          <div className="tf-menu-sep" />
          <p className="tf-panel-sec-title" style={{ margin: 0, padding: "4px 8px" }}>{t("stage")}</p>
          {STAGES.map((v) => (
            <button key={v} type="button" role="menuitemcheckbox" aria-checked={stages.has(v)} className="tf-menu-item" onClick={() => onStages(toggle(stages, v))}>
              <span style={{ width: 16, display: "inline-flex", justifyContent: "center" }} aria-hidden="true">
                <span className="tf-chip-dot" style={{ background: `var(--stage-${STAGE_KEY[v]})` }} />
              </span>
              {t(`stages.${v}`)}
              <MenuCheck on={stages.has(v)} />
            </button>
          ))}
          {channels && (
            <>
              <div className="tf-menu-sep" />
              <p className="tf-panel-sec-title" style={{ margin: 0, padding: "4px 8px" }}>{t("filter.channel")}</p>
              {(["whatsapp", "web"] as const).map((v) => (
                <button key={v} type="button" role="menuitemcheckbox" aria-checked={channels.has(v)} className="tf-menu-item" onClick={() => onChannels(toggle(channels, v))}>
                  <ChannelIcon channel={v} />
                  {tChannel(v)}
                  <MenuCheck on={channels.has(v)} />
                </button>
              ))}
            </>
          )}
          {count > 0 && (
            <>
              <div className="tf-menu-sep" />
              <button
                type="button"
                role="menuitem"
                className="tf-menu-item"
                onClick={() => {
                  onTemps(new Set());
                  onStages(new Set());
                  onChannels(new Set());
                }}
              >
                <Icon icon={X} />
                {t("filter.clear")}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function SortMenu({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) {
  const t = useTranslations("dashboard.leads");
  const [isOpen, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, isOpen, close);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <Button icon={ArrowUpDown} onClick={() => setOpen((v) => !v)} aria-expanded={isOpen} aria-haspopup="menu">
        {t("sort.button")}
      </Button>
      {isOpen && (
        <div role="menu" className="tf-menu tf-menu--sheet" style={{ left: 0, top: "calc(100% + 4px)", minWidth: 200 }}>
          {SORTS.map((v) => (
            <button
              key={v}
              type="button"
              role="menuitemradio"
              aria-checked={value === v}
              className="tf-menu-item"
              onClick={() => {
                onChange(v);
                close();
              }}
            >
              {t(`sort.${v}`)}
              <MenuCheck on={value === v} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MenuCheck({ on }: { on: boolean }) {
  // A la derecha: el icono/punto queda pegado al borde izquierdo como en el resto de menus.
  return <span style={{ width: 16, marginLeft: "auto", paddingLeft: "var(--space-3)", boxSizing: "content-box", display: "inline-flex", color: "var(--text)" }}>{on && <Icon icon={Check} small />}</span>;
}
