import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

interface KpiProps {
  label: ReactNode;
  icon?: LucideIcon;
  /** El numero. Sin valor se muestra `empty` (nunca un 0 que no dice nada) */
  value?: ReactNode;
  /** Variacion al lado del numero (<Delta>) */
  delta?: ReactNode;
  foot?: ReactNode;
  /** Texto cuando todavia no hay dato */
  empty?: ReactNode;
  /** Boton debajo (Ver 32 listos para cerrar) */
  action?: ReactNode;
  primary?: boolean;
  className?: string;
}

// Tarjeta de numero grande (KPI).
export function Kpi({ label, icon, value, delta, foot, empty, action, primary, className }: KpiProps) {
  return (
    <div className={cn("tf-card tf-kpi", primary && "tf-kpi--primary", className)}>
      <div className="tf-kpi-label">
        {icon && <Icon icon={icon} />}
        {label}
      </div>
      {value != null ? (
        <div className="tf-kpi-value">
          <span className="tf-kpi-num">{value}</span>
          {delta}
        </div>
      ) : (
        empty && <div className="tf-kpi-empty">{empty}</div>
      )}
      {foot && <div className="tf-kpi-foot">{foot}</div>}
      {action && <div style={{ alignSelf: "flex-start" }}>{action}</div>}
    </div>
  );
}
