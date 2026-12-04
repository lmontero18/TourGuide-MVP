"use client";

import { useTranslations } from "next-intl";
import type { BusinessMetrics, LeadStatus } from "@/types";

const STEPS: LeadStatus[] = ["new", "contacted", "qualified", "converted"];
// Azul cada vez mas oscuro y verde al reservar (como las etapas del lead).
const FILL: Record<string, string> = {
  new: "var(--info)",
  contacted: "color-mix(in srgb, var(--info) 80%, #000)",
  qualified: "color-mix(in srgb, var(--info) 62%, #000)",
  converted: "var(--stage-reservado)",
};

// Embudo centrado (flag metricsV2): cada paso cuenta las consultas que
// llegaron hasta ahi o mas lejos; el ancho baja con la cantidad.
export default function SalesFunnel({ data }: { data: BusinessMetrics }) {
  const t = useTranslations("dashboard.metrics.business.funnel");
  const counts = STEPS.map((_, i) => (i === 0 ? data.leads : STEPS.slice(i).reduce((sum, k) => sum + (data.funnel[k] ?? 0), 0)));
  const max = Math.max(1, counts[0]);
  const conversion = data.leads > 0 ? Math.round((counts[3] / data.leads) * 100) : null;
  // Donde se perdieron: las perdidas antes de cotizar y despues.
  const lost = data.funnel.lost ?? 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ol className="tf-funnel2" aria-label={t("title")}>
        {STEPS.map((step, i) => {
          const width = Math.max(34, (counts[i] / max) * 100 - i * 7);
          return (
            <li key={step} style={{ width: `${width}%`, background: FILL[step] }}>
              {t(`steps.${step}`)} · <span className="tf-num">{counts[i]}</span>
            </li>
          );
        })}
      </ol>
      <p className="caption" style={{ margin: 0, textAlign: "center", color: "var(--text-3)" }}>
        {conversion !== null && <>{t("total")} <b className="tf-num" style={{ color: "var(--text)" }}>{conversion}%</b></>}
        {lost > 0 && <>{conversion !== null && " · "}{t("lost", { count: lost })}</>}
      </p>
    </div>
  );
}
