import type { ReactNode } from "react";
import { Badge } from "./Badge";

interface KanbanColumnProps {
  title: string;
  /** Color de la barra de arriba (token de etapa) */
  color: string;
  count: number;
  /** Boton de opciones de la columna */
  action?: ReactNode;
  children: ReactNode;
}

// Columna del tablero de leads (KanbanColumn).
export function KanbanColumn({ title, color, count, action, children }: KanbanColumnProps) {
  return (
    <section className="tf-col" aria-label={title} style={{ minWidth: 0 }}>
      <div className="tf-col-bar" style={{ background: color }} />
      <div className="tf-col-head">
        <span>{title}</span>
        <Badge>{count}</Badge>
        {action && <span style={{ marginLeft: "auto" }}>{action}</span>}
      </div>
      {children}
    </section>
  );
}
