"use client";

import { useTranslations } from "next-intl";
import { Switch } from "@/components/ui/tourfy";
import { toast } from "sonner";
import { useEmailPrefs } from "@/hooks/useEmailPrefs";
import { useAuth } from "@/hooks/useAuth";
import { hasProFeature } from "@/lib/features";
import { ProLockFor } from "@/components/plans/ProGate";

// Correos que recibe el usuario actual. Los avisos importantes (cliente sin
// atender, pago rechazado, plantillas) no se pueden apagar; el resumen si.
export default function EmailPrefs() {
  const t = useTranslations("dashboard.settings.emails");
  const { dailySummary, setDailySummary } = useEmailPrefs();
  // Resumenes diario y mensual: Pro (CODE-206).
  const { featureFlags } = useAuth();
  const pro = hasProFeature(featureFlags, "emailSummaries");

  return (
    <section className="tf-card tf-section">
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <h2 className="section-title" style={{ margin: 0 }}>{t("title")}</h2>
        <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{t("sub")}</p>
      </div>
      {!pro ? <ProLockFor feature="emailSummaries" variant="inline" /> : (
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
        <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="label">{t("dailySummary")}</span>
          <span className="body" style={{ color: "var(--text-2)" }}>{t("dailySummaryHint")}</span>
        </span>
        <Switch
          checked={dailySummary ?? true}
          disabled={dailySummary === null}
          label={t("dailySummary")}
          onChange={async (next) => {
            const ok = await setDailySummary(next);
            if (!ok) toast.error(t("error"));
          }}
        />
      </div>
      )}
      <p className="caption" style={{ margin: 0, paddingTop: 12, borderTop: "1px solid var(--border)", color: "var(--text-3)" }}>{t("always")}</p>
    </section>
  );
}
