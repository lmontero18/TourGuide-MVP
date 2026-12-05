"use client";

import { useTranslations } from "next-intl";
import type { BusinessMetrics } from "@/types";

const MAX_ROWS = 8;

// Tours mas pedidos (flag metricsV2): el largo de la barra son las consultas;
// lo lleno, las que ya son reserva; lo punteado, las que todavia no.
// `ns`: los textos (vacio, "Otros", leyenda). Paises usa la misma barra.
export default function TourDemand({ tours, ns = "tours" }: { tours: BusinessMetrics["top_tours"]; ns?: "tours" | "countries" }) {
  const t = useTranslations(`dashboard.metrics.business.${ns}`);
  if (tours.length === 0) return <p className="body" style={{ margin: 0, color: "var(--text-3)" }}>{t("empty")}</p>;

  const shown = tours.slice(0, MAX_ROWS);
  const rest = tours.slice(MAX_ROWS);
  const rows = rest.length
    ? [...shown, { name: t("others", { count: rest.length }), leads: rest.reduce((s, x) => s + x.leads, 0), sales: rest.reduce((s, x) => s + x.sales, 0), other: true }]
    : shown;
  const max = Math.max(1, ...rows.map((x) => x.leads));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="caption tf-row" style={{ gap: 16, color: "var(--text-3)" }}>
        <span className="tf-row" style={{ gap: 6 }}><i className="tf-legend tf-legend--fill" aria-hidden="true" />{t("legendSales")}</span>
        <span className="tf-row" style={{ gap: 6 }}><i className="tf-legend tf-legend--dash" aria-hidden="true" />{t("legendOpen")}</span>
      </div>
      <ul className="tf-demand">
        {rows.map((tour) => {
          const sales = Math.min(tour.sales, tour.leads);
          const total = (tour.leads / max) * 100;
          const pct = tour.leads > 0 ? Math.round((sales / tour.leads) * 100) : 0;
          return (
            <li key={tour.name} className={"other" in tour ? "is-other" : undefined}>
              <span className="tf-demand-name" title={tour.name}>{tour.name}</span>
              <span className="tf-demand-bar" aria-hidden="true">
                <span style={{ width: `${total}%` }}>
                  {sales > 0 && <i className="tf-demand-fill" style={{ width: `${(sales / tour.leads) * 100}%` }} />}
                  {sales < tour.leads && <i className="tf-demand-open" />}
                </span>
              </span>
              <span className="tf-demand-val tf-num" aria-label={t("valueLabel", { sales, leads: tour.leads })}>
                <b>{sales}</b> / {tour.leads} · {pct}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
