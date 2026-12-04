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
import { Alert, Button, Field, SelectField } from "@/components/ui/tourfy";
import OrgLogoField from "@/components/settings/OrgLogoField";
import ProGate from "@/components/plans/ProGate";
import { useAuth } from "@/hooks/useAuth";
import { hasFeature } from "@/lib/features";
import { DEFAULT_RANGE, normalizeBusinessHours } from "@/lib/bot/businessHours";
import type { Organization } from "@/types";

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
  const initialHours = normalizeBusinessHours(initialOrg.bot_config?.business_hours);
  const [saving, setSaving] = useState(false);

  const [orgName, setOrgName] = useState(initialOrg.name);
  const [timezone, setTimezone] = useState(initialOrg.bot_config?.timezone ?? "America/Lima");
  const [weekdaysStart, setWeekdaysStart] = useState(initialHours.weekdays.start);
  const [weekdaysEnd, setWeekdaysEnd] = useState(initialHours.weekdays.end);
  const [weekendClosed, setWeekendClosed] = useState(initialHours.weekend === null);
  const [weekendStart, setWeekendStart] = useState(initialHours.weekend?.start ?? DEFAULT_RANGE.start);
  const [weekendEnd, setWeekendEnd] = useState(initialHours.weekend?.end ?? DEFAULT_RANGE.end);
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
            business_hours: {
              weekdays: { start: weekdaysStart, end: weekdaysEnd },
              weekend: weekendClosed ? null : { start: weekendStart, end: weekendEnd },
            },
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
                business_hours: {
                  weekdays: { start: weekdaysStart, end: weekdaysEnd },
                  weekend: weekendClosed ? null : { start: weekendStart, end: weekendEnd },
                },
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

  const savedHours = JSON.stringify(initialHours);
  const hours = { weekdays: { start: weekdaysStart, end: weekdaysEnd }, weekend: weekendClosed ? null : { start: weekendStart, end: weekendEnd } };
  const [baseline, setBaseline] = useState({ name: initialOrg.name, timezone: initialOrg.bot_config?.timezone ?? "America/Lima", hours: savedHours, afterHoursOnly: initialOrg.bot_config?.after_hours_only === true });
  const dirtyOrg = orgName !== baseline.name || timezone !== baseline.timezone;
  const dirtyHours = JSON.stringify(hours) !== baseline.hours || afterHoursOnly !== baseline.afterHoursOnly;
  const dirty = dirtyOrg || dirtyHours;
  const discard = () => {
    const h = JSON.parse(baseline.hours) as typeof initialHours;
    setOrgName(baseline.name);
    setTimezone(baseline.timezone);
    setWeekdaysStart(h.weekdays.start);
    setWeekdaysEnd(h.weekdays.end);
    setWeekendClosed(h.weekend === null);
    setWeekendStart(h.weekend?.start ?? DEFAULT_RANGE.start);
    setWeekendEnd(h.weekend?.end ?? DEFAULT_RANGE.end);
    setAfterHoursOnly(baseline.afterHoursOnly);
  };
  const save = async () => {
    const ok = await handleSave();
    if (ok) setBaseline({ name: orgName.trim(), timezone, hours: JSON.stringify(hours), afterHoursOnly });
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
        {HoursRow({ label: t("hours.weekdays"), start: weekdaysStart, end: weekdaysEnd, onStart: setWeekdaysStart, onEnd: setWeekdaysEnd })}
        {!weekendClosed && HoursRow({ label: t("hours.weekend"), start: weekendStart, end: weekendEnd, onStart: setWeekendStart, onEnd: setWeekendEnd })}
        <label className="tf-row" style={{ paddingTop: 12, borderTop: "1px solid var(--border)", color: "var(--text-2)", cursor: "pointer" }}>
          <input type="checkbox" checked={weekendClosed} onChange={(e) => setWeekendClosed(e.target.checked)} style={{ accentColor: "var(--accent)", width: 16, height: 16 }} />
          <span className="body">{t("hours.closedWeekends")}</span>
        </label>
        {canAfterHours && (
          <label className="tf-row" style={{ paddingTop: 12, borderTop: "1px solid var(--border)", cursor: "pointer", alignItems: "flex-start", gap: 10 }}>
            <input type="checkbox" checked={afterHoursOnly} onChange={(e) => setAfterHoursOnly(e.target.checked)} style={{ accentColor: "var(--accent)", width: 16, height: 16, marginTop: 3, flex: "none" }} />
            <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span className="body" style={{ color: "var(--text)" }}>{t("hours.afterHoursOnly")}</span>
              <span className="caption" style={{ color: "var(--text-2)" }}>{t("hours.afterHoursOnlyHint")}</span>
            </span>
          </label>
        )}
      </section>
    </SettingsShell>
  );
}
