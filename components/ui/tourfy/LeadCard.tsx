import type { KeyboardEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface LeadCardProps {
  name: string;
  /** Tour de interes (o "Sin tour elegido todavia") */
  sub?: ReactNode;
  /** Temperatura y otros chips */
  chips?: ReactNode;
  /** Proximo paso sugerido por la IA */
  next?: ReactNode;
  /** Fecha, grupo, idioma, recogida (spans con icono; .tf-missing si falta) */
  meta?: ReactNode;
  /** Izquierda del pie: monto o "Falta monto" */
  footStart?: ReactNode;
  /** Derecha del pie: hace cuanto / boton Reservado */
  footEnd?: ReactNode;
  selected?: boolean;
  onOpen?: () => void;
  className?: string;
}

// Tarjeta de lead del tablero (LeadCard). Se abre con clic o Enter.
export function LeadCard({ name, sub, chips, next, meta, footStart, footEnd, selected, onOpen, className }: LeadCardProps) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen?.();
    }
  };
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected || undefined}
      className={cn("tf-card tf-lead", selected && "is-selected", className)}
      style={{ width: "auto", minWidth: 0 }}
      onClick={onOpen}
      onKeyDown={onKeyDown}
    >
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <div className="tf-lead-name" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {name}
        </div>
        {sub && <div className="tf-lead-sub">{sub}</div>}
      </div>
      {chips && <div className="tf-row">{chips}</div>}
      {next && <div className="tf-lead-next">{next}</div>}
      {meta && <div className="tf-meta">{meta}</div>}
      {(footStart || footEnd) && (
        <div className="tf-lead-foot">
          <span>{footStart}</span>
          {footEnd}
        </div>
      )}
    </div>
  );
}
