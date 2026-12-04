"use client";

import { useTranslations } from "next-intl";
import type { BusinessMetrics, LeadStatus } from "@/types";

const STEPS: LeadStatus[] = ["new", "contacted", "qualified", "converted"];
// Los mismos colores que las etapas del lead en el tablero (chips del DS):
// fondo suave con el texto de la etapa, y Reservadas en verde lleno.
const STAGE: Record<string, string> = { new: "nuevo", contacted: "cotizando", qualified: "listo", converted: "reservado" };
const fill = (step: string) =>
  step === "converted"
    ? { background: "var(--stage-reservado)", color: "#fff" }
    : { background: `var(--stage-${STAGE[step]}-bg)`, color: `var(--stage-${STAGE[step]}-text)`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, var(--stage-${STAGE[step]}) 35%, transparent)` };

// Embudo centrado (flag metricsV2): cada paso cuenta las consultas que
// llegaron hasta ahi o mas lejos; el ancho es proporcional a la cantidad.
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
          // Ancho proporcional a la cantidad: mismo numero, mismo ancho. Con un
          // minimo para que el texto entre.
          const width = Math.max(28, (counts[i] / max) * 100);
          return (
            <li key={step} style={{ width: `${width}%`, ...fill(step) }}>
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
