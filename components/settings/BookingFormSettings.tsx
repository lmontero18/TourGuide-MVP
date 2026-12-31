"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button, TextareaField } from "@/components/ui/tourfy";
import { useAuth } from "@/hooks/useAuth";
import { useOrganization } from "@/hooks/useOrganization";
import { BOOKING_FORM_MAX } from "@/lib/bot/limits";
import { hasFeature } from "@/lib/features";
import { queryKeys } from "@/lib/query/keys";
import type { Organization } from "@/types";

// Configuracion > Bot (flag bookingForm): los datos que el bot le pide al
// cliente que quiere reservar. Ver botLimitsWithForm en lib/bot/limits.ts.
export default function BookingFormSettings() {
  const { featureFlags } = useAuth();
  const { data: org } = useOrganization();
  if (!hasFeature(featureFlags, "bookingForm") || !org) return null;
  return <Form org={org} />;
}

function Form({ org }: { org: Organization }) {
  const t = useTranslations("dashboard.settings.bookingForm");
  const queryClient = useQueryClient();
  const [baseline, setBaseline] = useState(org.bot_config?.booking_form ?? "");
  const [value, setValue] = useState(baseline);
  const [saving, setSaving] = useState(false);
  const dirty = value.trim() !== baseline.trim();

  const save = async () => {
    const next = value.trim();
    setSaving(true);
    try {
      const res = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bot_config: { booking_form: next } }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error ?? t("errorSave"));
      queryClient.setQueryData<Organization>(queryKeys.organization, (prev) =>
        prev ? { ...prev, bot_config: { ...prev.bot_config, booking_form: next } } : prev
      );
      setBaseline(next);
      toast.success(t("saved"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errorSave"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="tf-card tf-section">
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <h2 className="section-title" style={{ margin: 0 }}>{t("title")}</h2>
        <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{t("sub")}</p>
      </div>

      <TextareaField
        label={t("label")}
        help={`${t("hint")} (${value.length}/${BOOKING_FORM_MAX})`}
        value={value}
        placeholder={t("placeholder")}
        maxLength={BOOKING_FORM_MAX}
        rows={8}
        onChange={(e) => setValue(e.target.value)}
      />

      {(dirty || !value) && (
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          {!value && <Button variant="ghost" disabled={saving} onClick={() => setValue(t("placeholder"))}>{t("example")}</Button>}
          {dirty && <Button variant="ghost" disabled={saving} onClick={() => setValue(baseline)}>{t("discard")}</Button>}
          {dirty && <Button variant="primary" icon={Check} disabled={saving} onClick={save}>{saving ? t("saving") : t("save")}</Button>}
        </div>
      )}
    </section>
  );
}
