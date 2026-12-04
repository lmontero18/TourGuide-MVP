"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Alert, Button, Switch, TextareaField } from "@/components/ui/tourfy";
import SettingsSkeleton from "@/components/settings/SettingsSkeleton";
import { useOrganization } from "@/hooks/useOrganization";
import { queryKeys } from "@/lib/query/keys";
import { RETURNING_DAYS } from "@/lib/bot/greeting";
import type { Organization } from "@/types";

const MAX = 500;

// Configuracion > Bot (flag botGreeting): saludo inicial que escribe la agencia
// y bienvenida a clientes que vuelven. El bot los usa por mensaje (ver
// lib/bot/greeting.ts y el webhook de WhatsApp).
export default function BotGreetingSettings() {
  const t = useTranslations("dashboard.settings.greeting");
  const { data: org, isError } = useOrganization();
  if (isError) return <Alert tone="error" title={t("errorLoad")} />;
  if (!org) return <SettingsSkeleton />;
  return <Form org={org} />;
}

function Form({ org }: { org: Organization }) {
  const t = useTranslations("dashboard.settings.greeting");
  const queryClient = useQueryClient();
  const initial = { greeting: org.bot_config?.greeting ?? "", welcomeBack: org.bot_config?.welcome_back === true };
  const [baseline, setBaseline] = useState(initial);
  const [greeting, setGreeting] = useState(initial.greeting);
  const [welcomeBack, setWelcomeBack] = useState(initial.welcomeBack);
  const [saving, setSaving] = useState(false);
  const dirty = greeting.trim() !== baseline.greeting.trim() || welcomeBack !== baseline.welcomeBack;

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bot_config: { greeting: greeting.trim(), welcome_back: welcomeBack } }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error ?? t("errorSave"));
      queryClient.setQueryData<Organization>(queryKeys.organization, (prev) =>
        prev ? { ...prev, bot_config: { ...prev.bot_config, greeting: greeting.trim(), welcome_back: welcomeBack } } : prev
      );
      setBaseline({ greeting: greeting.trim(), welcomeBack });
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
        label={t("greeting")}
        help={`${t("greetingHint")} (${greeting.length}/${MAX})`}
        placeholder={t("greetingPlaceholder")}
        value={greeting}
        maxLength={MAX}
        rows={3}
        onChange={(e) => setGreeting(e.target.value)}
      />

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
        <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="label">{t("welcomeBack")}</span>
          <span className="body" style={{ color: "var(--text-2)" }}>{t("welcomeBackHint", { days: RETURNING_DAYS })}</span>
        </span>
        <Switch checked={welcomeBack} onChange={setWelcomeBack} label={t("welcomeBack")} />
      </div>

      {dirty && (
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <Button variant="ghost" disabled={saving} onClick={() => { setGreeting(baseline.greeting); setWelcomeBack(baseline.welcomeBack); }}>{t("discard")}</Button>
          <Button variant="primary" icon={Check} disabled={saving} onClick={save}>{saving ? t("saving") : t("save")}</Button>
        </div>
      )}
    </section>
  );
}
