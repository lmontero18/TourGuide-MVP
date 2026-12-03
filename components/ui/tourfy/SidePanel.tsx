import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

// Piezas del panel lateral (SidePanel). Orden fijo de la ficha: Que esta
// pasando -> Datos del viaje -> Marcar reservado.

interface PanelSectionProps {
  title?: string;
  /** Accion a la derecha del titulo ("Actualizar con IA") */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function PanelSection({ title, action, children, className, style }: PanelSectionProps) {
  return (
    <div className={cn("tf-panel-sec", className)} style={style}>
      {title && (
        <div className="tf-panel-sec-title">
          <span>{title}</span>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export interface DataItem {
  icon: LucideIcon;
  label: string;
  /** Sin valor: se muestra "missing" ("Falta fecha"), nunca vacio */
  value?: ReactNode;
  missing?: string;
  numeric?: boolean;
}

interface DataListProps {
  items: DataItem[];
  style?: CSSProperties;
}

export function DataList({ items, style }: DataListProps) {
  return (
    <dl className="tf-dl" style={{ margin: 0, ...style }}>
      {items.map((item) => (
        <div key={item.label} style={{ display: "contents" }}>
          <dt>
            <Icon icon={item.icon} small />
            {item.label}
          </dt>
          <dd className={cn(item.value == null && "tf-missing", item.numeric && "tf-num")}>{item.value ?? item.missing}</dd>
        </div>
      ))}
    </dl>
  );
}

interface NextStepProps {
  label: string;
  children: ReactNode;
}

// Proximo paso sugerido por la IA.
export function NextStep({ label, children }: NextStepProps) {
  return (
    <div className="tf-next">
      <Icon icon={ArrowRight} small />
      <span>
        <strong style={{ fontWeight: 600 }}>{label}</strong> {children}
      </span>
    </div>
  );
}
