import type { ReactNode } from "react";

export interface FunnelStep {
  key: string;
  name: ReactNode;
  /** Color del punto (token de etapa, ej. var(--stage-cotizando)) */
  color: string;
  value: number;
  /** % contra el paso anterior; sin valor en el primero */
  pct?: number;
  /** Nota debajo del paso (donde se cae el embudo) */
  drop?: ReactNode;
}

// Embudo de ventas: barra proporcional al primer paso.
export function Funnel({ steps, label }: { steps: FunnelStep[]; label: string }) {
  const max = Math.max(1, steps[0]?.value ?? 1);
  return (
    <div className="tf-funnel" role="list" aria-label={label}>
      {steps.map((step) => (
        <div key={step.key} role="listitem" style={{ display: "contents" }}>
          <div className="tf-funnel-row">
            <span className="tf-funnel-name">
              <span className="tf-chip-dot" style={{ background: step.color }} aria-hidden="true" />
              {step.name}
            </span>
            <div className="tf-funnel-track" aria-hidden="true">
              <div className="tf-funnel-fill" style={{ width: `${Math.round((step.value / max) * 100)}%` }} />
            </div>
            <span className="tf-funnel-val">
              {step.value}
              {step.pct != null && <small>{step.pct}%</small>}
            </span>
          </div>
          {step.drop && <div className="tf-funnel-drop">{step.drop}</div>}
        </div>
      ))}
    </div>
  );
}
