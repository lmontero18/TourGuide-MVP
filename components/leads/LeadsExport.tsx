"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { fetchLeadsForExport } from "@/hooks/useLeads";
import { useAuth } from "@/hooks/useAuth";
import { hasFeature } from "@/lib/features";
import { downloadCsv } from "@/lib/csv";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/tourfy";

const PERIODS = [
  { key: "7d", days: 7 },
  { key: "30d", days: 30 },
  { key: "90d", days: 90 },
  { key: "12m", days: 365 },
  { key: "all", days: null },
] as const;

// Inicio del periodo (null = todos). Fuera del componente: se llama desde el
// handler del menu, no durante el render.
function sinceFor(days: number | null): string | null {
  return days ? new Date(Date.now() - days * 86_400_000).toISOString() : null;
}

// "Exportar" del tablero de leads: elige el periodo y baja un CSV con la
// ficha completa de cada lead (lo que pidio Ecoterra en el demo).
export default function LeadsExport() {
  const t = useTranslations("dashboard.leads.export");
  const tL = useTranslations("dashboard.leads");
  const locale = useLocale();
  const { featureFlags } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function run(period: (typeof PERIODS)[number]) {
    setOpen(false);
    setBusy(true);
    try {
      const rows = await fetchLeadsForExport(sinceFor(period.days));
      if (!rows.length) {
        toast(t("empty"));
        return;
      }
      const date = (iso: string | null) => (iso ? new Date(iso).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" }) : "");
      const extra = hasFeature(featureFlags, "leadContact") ? (["travel_time", "full_name", "email", "country"] as const) : [];
      const header = [
        t("cols.created"), t("cols.name"), t("cols.phone"), t("cols.stage"), t("cols.temperature"),
        tL("fields.tour_interest"), tL("fields.travel_date"), tL("fields.group_size"), tL("fields.quote"),
        tL("fields.pickup"), tL("fields.needs"), tL("fields.language"), tL("summary"), tL("fields.next_step"),
        t("cols.amount"), t("cols.currency"), t("cols.closed"), t("cols.agent"),
        ...extra.map((k) => tL(`fields.${k}`)),
      ];
      const temp = { browsing: "cold", quoting: "warm", ready: "hot" } as const;
      const body = rows.map((l) => [
        date(l.created_at),
        l.contact?.name ?? "",
        l.contact?.phone ?? "",
        tL(`stages.${l.status}`),
        l.intent ? tL(`temperature.${temp[l.intent]}`) : "",
        l.tour_interest ?? "",
        l.metadata?.travel_date ?? "",
        l.metadata?.group_size ?? "",
        l.metadata?.quote ?? "",
        l.metadata?.pickup ?? "",
        l.metadata?.needs ?? "",
        l.metadata?.language ?? "",
        l.summary ?? "",
        l.next_step ?? "",
        l.amount ?? "",
        l.amount != null ? (l.currency ?? "USD") : "",
        date(l.closed_at),
        l.conversation?.assigned_agent?.full_name || l.conversation?.assigned_agent?.email || "",
        ...extra.map((k) => l.metadata?.[k] ?? ""),
      ]);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadCsv(`${t("filename")}-${period.key}-${stamp}.csv`, [header, ...body]);
      toast.success(t("done", { count: rows.length }));
    } catch {
      toast.error(t("error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ position: "relative" }} ref={ref}>
      <Button variant="secondary" icon={Download} onClick={() => setOpen((v) => !v)} disabled={busy} aria-expanded={open} aria-haspopup="menu">
        {busy ? t("exporting") : t("button")}
      </Button>
      {open && (
        <div role="menu" className="tf-menu" style={{ right: 0, top: "calc(100% + 4px)" }}>
          <p className="tf-panel-sec-title" style={{ margin: 0, padding: "4px 8px" }}>{t("period")}</p>
          {PERIODS.map((p) => (
            <button key={p.key} type="button" role="menuitem" className="tf-menu-item" onClick={() => void run(p)}>
              {t(`periods.${p.key}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
