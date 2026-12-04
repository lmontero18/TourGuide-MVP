"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useOrganization } from "@/hooks/useOrganization";
import { queryKeys } from "@/lib/query/keys";
import { useTranslations } from "next-intl";
import { TIMEZONES, utcOffsetLabel } from "@/lib/timezones";
import { toast } from "sonner";
import SettingsSkeleton from "@/components/settings/SettingsSkeleton";
import SettingsShell, { SaveBar } from "@/components/settings/SettingsShell";
import { Check, Clock } from "lucide-react";
import { Alert, Button, Field, SelectField, Switch } from "@/components/ui/tourfy";
import OrgLogoField from "@/components/settings/OrgLogoField";
import ProGate from "@/components/plans/ProGate";
import { useAuth } from "@/hooks/useAuth";
import { hasFeature } from "@/lib/features";
import { DEFAULT_RANGE, expandDays, weeklyFromDays } from "@/lib/bot/businessHours";
import type { BusinessHours, Organization, WeeklyBusinessHours } from "@/types";

// Orden en pantalla: lunes a domingo (indice 0 = domingo, como Date.getDay).
const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;
type Days = (BusinessHours | null)[];

// La org viene de TanStack Query (compartida con Tours): con cache abre al
// instante. El formulario se monta una vez con esos datos y es dueño de su
// estado, asi un refetch en segundo plano no pisa lo que se esta editando.
export default function SettingsPage() {
  const t = useTranslations("dashboard.settings");
  const { data: org, isError } = useOrganization();

  return (
    <>
      {org ? (
        <SettingsForm initialOrg={org} />
      ) : (
        <SettingsShell>{isError ? <Alert tone="error" title={t("errors.load")} /> : <SettingsSkeleton />}</SettingsShell>
      )}
    </>
  );
}

function SettingsForm({ initialOrg }: { initialOrg: Organization }) {
  const t = useTranslations("dashboard.settings");
  const queryClient = useQueryClient();
  const { featureFlags, setOrgBranding } = useAuth();
  // Flag hoursByDay: un horario por cada dia. Sin el flag, la pantalla de
  // antes (lunes a viernes + fin de semana) edita los mismos 7 dias.
  const byDay = hasFeature(featureFlags, "hoursByDay");
  const initialDays = expandDays(initialOrg.bot_config?.business_hours);
  const [saving, setSaving] = useState(false);

  const [orgName, setOrgName] = useState(initialOrg.name);
  const [timezone, setTimezone] = useState(initialOrg.bot_config?.timezone ?? "America/Lima");
  const [days, setDays] = useState<Days>(initialDays);
  // Ultimo horario de cada dia: al volver a abrir un dia cerrado, vuelve ese.
  const [memo, setMemo] = useState<BusinessHours[]>(initialDays.map((r) => r ?? DEFAULT_RANGE));
  const setRange = (which: readonly number[], patch: Partial<BusinessHours>) => {
    setDays((prev) => prev.map((r, i) => (which.includes(i) ? { ...(r ?? memo[i]), ...patch } : r)));
    setMemo((prev) => prev.map((r, i) => (which.includes(i) ? { ...(days[i] ?? r), ...patch } : r)));
  };
  const setOpen = (which: readonly number[], open: boolean) =>
    setDays((prev) => prev.map((r, i) => (which.includes(i) ? (open ? (r ?? memo[i]) : null) : r)));
  // Flag afterHoursOnly: el bot contesta solo fuera del horario de atencion.
  const canAfterHours = hasFeature(featureFlags, "afterHoursOnly");
  const [afterHoursOnly, setAfterHoursOnly] = useState(initialOrg.bot_config?.after_hours_only === true);

  // Nombre del pais/ciudad segun el idioma; zonas fuera de la lista muestran el id.
  const tzLabel = (tz: { id: string; label: string }) => {
    const key = `timezones.${tz.id.replaceAll("/", "_")}`;
    return t.has(key) ? t(key) : tz.label;
  };

  const handleSave = async () => {
    if (!orgName.trim()) {
      toast.error(t("errors.nameRequired"));
      return false;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: orgName.trim(),
          bot_config: {
            timezone,
            business_hours: hours,
            ...(canAfterHours ? { after_hours_only: afterHoursOnly } : {}),
          },
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? t("errors.save"));
      // La cache de TanStack Query queda igual a lo guardado.
      queryClient.setQueryData<Organization>(queryKeys.organization, (prev) =>
        prev
          ? {
              ...prev,
              name: orgName.trim(),
              bot_config: {
                ...prev.bot_config,
                timezone,
                business_hours: hours,
                ...(canAfterHours ? { after_hours_only: afterHoursOnly } : {}),
              },
            }
          : prev
      );
      setOrgBranding({ name: orgName.trim() });
      toast.success(t("saved"));
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errors.save"));
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Lo que se guarda. Con el flag van los 7 dias (y weekdays/weekend sacados
  // de ahi); sin el flag, el formato de antes.
  const toHours = (d: Days): WeeklyBusinessHours => (byDay ? weeklyFromDays(d) : { weekdays: d[1] ?? DEFAULT_RANGE, weekend: d[6] });
  const hours = toHours(days);
  const [baseline, setBaseline] = useState({ name: initialOrg.name, timezone: initialOrg.bot_config?.timezone ?? "America/Lima", hours: JSON.stringify(toHours(initialDays)), days: initialDays, afterHoursOnly: initialOrg.bot_config?.after_hours_only === true });
  const dirtyOrg = orgName !== baseline.name || timezone !== baseline.timezone;
  const dirtyHours = JSON.stringify(hours) !== baseline.hours || afterHoursOnly !== baseline.afterHoursOnly;
  const dirty = dirtyOrg || dirtyHours;
  const discard = () => {
    setOrgName(baseline.name);
    setTimezone(baseline.timezone);
    setDays(baseline.days);
    setAfterHoursOnly(baseline.afterHoursOnly);
  };
  const save = async () => {
    const ok = await handleSave();
    if (ok) setBaseline({ name: orgName.trim(), timezone, hours: JSON.stringify(hours), days, afterHoursOnly });
  };

  const HoursRow = ({ label, start, end, onStart, onEnd }: { label: string; start: string; end: string; onStart: (v: string) => void; onEnd: (v: string) => void }) => (
    <div className="tf-hours-row">
      <span className="label" style={{ paddingBottom: 10 }}>{label}</span>
      <Field label={t("hours.opens")} icon={Clock} type="time" value={start} onChange={(e) => onStart(e.target.value)} aria-label={`${t("hours.opens")} ${label}`} />
      <Field label={t("hours.closes")} icon={Clock} type="time" value={end} onChange={(e) => onEnd(e.target.value)} aria-label={`${t("hours.closes")} ${label}`} />
    </div>
  );

  return (
    <SettingsShell
      footer={
        dirty && (
          <SaveBar note={t("unsaved", { section: dirtyHours && !dirtyOrg ? t("hours.title") : dirtyOrg && !dirtyHours ? t("org.title") : t("bothSections") })}>
            <Button variant="ghost" onClick={discard} disabled={saving}>{t("discard")}</Button>
            <Button variant="primary" icon={Check} onClick={save} disabled={saving}>{saving ? t("saving") : t("save")}</Button>
          </SaveBar>
        )
      }
    >
      <section className="tf-card tf-section">
        <h2 className="section-title" style={{ margin: 0 }}>{t("org.title")}</h2>
        <Field label={t("org.name")} value={orgName} onChange={(e) => setOrgName(e.target.value)} />
        {hasFeature(featureFlags, "orgBranding") && (
          <ProGate feature="branding" variant="inline">
            <OrgLogoField orgName={orgName} />
          </ProGate>
        )}
        <SelectField label={t("org.timezone")} value={timezone} onChange={(e) => setTimezone(e.target.value)}>
          {/* Si la org tiene una zona fuera de la lista, se muestra igual */}
          {(TIMEZONES.some((tz) => tz.id === timezone) ? TIMEZONES : [{ id: timezone, label: timezone }, ...TIMEZONES]).map((tz) => (
            <option key={tz.id} value={tz.id}>
              {tzLabel(tz)} ({utcOffsetLabel(tz.id)})
            </option>
          ))}
        </SelectField>
      </section>

      <section className="tf-card tf-section" style={{ gap: 4 }}>
        <h2 className="section-title" style={{ margin: 0 }}>{t("hours.title")}</h2>
        <span className="body" style={{ color: "var(--text-2)", marginBottom: 8 }}>{t("hours.sub")}</span>
        {byDay ? (
          <div className="tf-days" role="group" aria-label={t("hours.title")}>
            {WEEK.map((d) => {
              const range = days[d];
              const name = t(`hours.days.${d}`);
              return (
                <div key={d} className="tf-day-row">
                  <span className="label">{name}</span>
                  <Switch checked={!!range} onChange={(open) => setOpen([d], open)} label={t("hours.openOn", { day: name })} />
                  {range ? (
                    <span className="tf-day-times">
                      <span className="tf-input"><input type="time" value={range.start} onChange={(e) => setRange([d], { start: e.target.value })} aria-label={`${t("hours.opens")} ${name}`} /></span>
                      <span className="caption" style={{ color: "var(--text-3)" }}>–</span>
                      <span className="tf-input"><input type="time" value={range.end} onChange={(e) => setRange([d], { end: e.target.value })} aria-label={`${t("hours.closes")} ${name}`} /></span>
                    </span>
                  ) : (
                    <span className="body" style={{ color: "var(--text-3)" }}>{t("hours.closed")}</span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <>
            {HoursRow({ label: t("hours.weekdays"), start: (days[1] ?? DEFAULT_RANGE).start, end: (days[1] ?? DEFAULT_RANGE).end, onStart: (v) => setRange([1, 2, 3, 4, 5], { start: v }), onEnd: (v) => setRange([1, 2, 3, 4, 5], { end: v }) })}
            {days[6] && HoursRow({ label: t("hours.weekend"), start: days[6].start, end: days[6].end, onStart: (v) => setRange([0, 6], { start: v }), onEnd: (v) => setRange([0, 6], { end: v }) })}
            <label className="tf-row" style={{ paddingTop: 12, borderTop: "1px solid var(--border)", color: "var(--text-2)", cursor: "pointer" }}>
              <input type="checkbox" checked={!days[6]} onChange={(e) => setOpen([0, 6], !e.target.checked)} style={{ accentColor: "var(--accent)", width: 16, height: 16 }} />
              <span className="body">{t("hours.closedWeekends")}</span>
            </label>
          </>
        )}
        {canAfterHours && (
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, paddingTop: 12, marginTop: 4, borderTop: "1px solid var(--border)" }}>
            <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span className="label">{t("hours.afterHoursOnly")}</span>
              <span className="body" style={{ color: "var(--text-2)" }}>{t("hours.afterHoursOnlyHint")}</span>
            </span>
            <Switch checked={afterHoursOnly} onChange={setAfterHoursOnly} label={t("hours.afterHoursOnly")} />
          </div>
        )}
      </section>
    </SettingsShell>
  );
}
