import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

interface BadgeProps {
  /** Blanco (accent): conversaciones que esperan a una persona. Gris: total informativo. */
  attention?: boolean;
  children: ReactNode;
  className?: string;
}

// Contador (Badge). Si el numero no coincide con la lista, no se muestra.
export function Badge({ attention, children, className }: BadgeProps) {
  return <span className={cn("tf-badge", attention && "tf-badge--attention", className)}>{children}</span>;
}

interface DeltaProps {
  direction: "up" | "down" | "flat";
  /** Con flecha y signo: "↑ +12%" */
  children: ReactNode;
}

// Variacion de un KPI, al lado del numero.
export function Delta({ direction, children }: DeltaProps) {
  return <span className={cn("tf-delta", `tf-delta--${direction}`)}>{children}</span>;
}

interface TagProps {
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}

// Etiqueta: idioma, "Fuera de horario", categoria de plantilla...
export function Tag({ icon, children, className }: TagProps) {
  return (
    <span className={cn("tf-tag", className)}>
      {icon && <Icon icon={icon} small />}
      {children}
    </span>
  );
}
