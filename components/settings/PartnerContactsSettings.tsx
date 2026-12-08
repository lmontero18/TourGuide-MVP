"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Switch } from "@/components/ui/tourfy";
import { useAuth } from "@/hooks/useAuth";
import { useOrganization } from "@/hooks/useOrganization";
import { hasFeature } from "@/lib/features";
import { queryKeys } from "@/lib/query/keys";
import type { Organization } from "@/types";

// Configuracion > Bot (flag partnersAsCustomers): "Hoteles y agencias que me
// mandan clientes". Prendido, la IA los cuenta como clientes al traspaso (bot y
// lead) en vez de marcarlos como negocio (lib/contacts/classify.ts).
export default function PartnerContactsSettings() {
  const { featureFlags } = useAuth();
  const { data: org } = useOrganization();
  if (!hasFeature(featureFlags, "partnersAsCustomers") || !org) return null;
  return <Form org={org} />;
}

function Form({ org }: { org: Organization }) {
  const t = useTranslations("dashboard.settings.partners");
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(org.bot_config?.partners_are_customers === true);
  const [saving, setSaving] = useState(false);

  // Se guarda al tocar el interruptor; si falla, vuelve a como estaba.
  const toggle = async (next: boolean) => {
    setEnabled(next);
    setSaving(true);
    try {
      const res = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bot_config: { partners_are_customers: next } }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error ?? t("errorSave"));
      queryClient.setQueryData<Organization>(queryKeys.organization, (prev) =>
        prev ? { ...prev, bot_config: { ...prev.bot_config, partners_are_customers: next } } : prev
      );
      toast.success(t("saved"));
    } catch (err) {
      setEnabled(!next);
      toast.error(err instanceof Error ? err.message : t("errorSave"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="tf-card tf-section">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
        <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <h2 className="section-title" style={{ margin: 0 }}>{t("title")}</h2>
          <span className="body" style={{ color: "var(--text-2)" }}>{t("hint")}</span>
        </span>
        <Switch checked={enabled} onChange={(v) => { if (!saving) void toggle(v); }} label={t("title")} />
      </div>
    </section>
  );
}
