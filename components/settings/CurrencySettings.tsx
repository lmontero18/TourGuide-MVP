"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Alert, Button, SelectField } from "@/components/ui/tourfy";
import SettingsSkeleton from "@/components/settings/SettingsSkeleton";
import { useOrganization } from "@/hooks/useOrganization";
import { queryKeys } from "@/lib/query/keys";
import { CURRENCIES, currencySymbol, orgCurrencies } from "@/lib/currencies";
import type { Organization } from "@/types";

// Configuracion > Bot > Monedas: en que cobra la agencia. Con una segunda
// moneda cada precio del tour tiene monto en las dos (TourDrawer) y el bot da
// el de la principal (lib/bot/compilePrompt.ts:currencyRule).
export default function CurrencySettings() {
  const t = useTranslations("dashboard.settings.currencies");
  const { data: org, isError } = useOrganization();
  if (isError) return <Alert tone="error" title={t("errorLoad")} />;
  if (!org) return <SettingsSkeleton />;
  return <Form org={org} />;
}

function Form({ org }: { org: Organization }) {
  const t = useTranslations("dashboard.settings.currencies");
  const queryClient = useQueryClient();
  const saved = orgCurrencies(org.bot_config);
  // Sin configurar: la moneda que mas usan sus tours.
  const guess = (() => {
    const count = new Map<string, number>();
    for (const tour of org.tours ?? []) for (const p of tour.prices ?? []) count.set(p.currency, (count.get(p.currency) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "USD";
  })();
  const initial = { main: saved[0] ?? guess, other: saved[1] ?? "" };
  const [baseline, setBaseline] = useState(initial);
  const [main, setMain] = useState(initial.main);
  const [other, setOther] = useState(initial.other);
  const [saving, setSaving] = useState(false);
  const dirty = main !== baseline.main || other !== baseline.other || saved.length === 0;
  const options = (exclude?: string) => [...new Set([...CURRENCIES, main, other].filter(Boolean))].filter((c) => c !== exclude);

  const save = async () => {
    const currencies = other ? [main, other] : [main];
    setSaving(true);
    try {
      const res = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bot_config: { currencies } }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error ?? t("errorSave"));
      queryClient.setQueryData<Organization>(queryKeys.organization, (prev) =>
        prev ? { ...prev, bot_config: { ...prev.bot_config, currencies } } : prev
      );
      setBaseline({ main, other });
      toast.success(t("saved"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errorSave"));
    } finally {
      setSaving(false);
    }
  };

  const label = (c: string) => `${currencySymbol(c)} ${c} · ${t.has(`names.${c}`) ? t(`names.${c}`) : c}`;

  return (
    <section id="monedas" className="tf-card tf-section">
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <h2 className="section-title" style={{ margin: 0 }}>{t("title")}</h2>
        <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{t("sub")}</p>
      </div>

      <div className="tf-g2">
        <SelectField label={t("main")} help={t("mainHint")} value={main} onChange={(e) => { setMain(e.target.value); if (e.target.value === other) setOther(""); }}>
          {options().map((c) => <option key={c} value={c}>{label(c)}</option>)}
        </SelectField>
        <SelectField label={t("other")} help={t("otherHint")} value={other} onChange={(e) => setOther(e.target.value)}>
          <option value="">{t("none")}</option>
          {options(main).map((c) => <option key={c} value={c}>{label(c)}</option>)}
        </SelectField>
      </div>

      {other && <Alert tone="info" title={t("dualInfo", { main, other })} />}

      {dirty && (
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          {saved.length > 0 && <Button variant="ghost" disabled={saving} onClick={() => { setMain(baseline.main); setOther(baseline.other); }}>{t("discard")}</Button>}
          <Button variant="primary" icon={Check} disabled={saving} onClick={save}>{saving ? t("saving") : t("save")}</Button>
        </div>
      )}
    </section>
  );
}
