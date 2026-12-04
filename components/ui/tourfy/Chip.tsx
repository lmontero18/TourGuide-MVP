import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronDown, Flame, Snowflake, Thermometer } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

export type StageKey = "nuevo" | "cotizando" | "listo" | "reservado" | "perdido";
export type TempKey = "frio" | "tibio" | "caliente";

interface StageChipProps {
  stage: StageKey;
  /** Nombre completo de la etapa ("Listo para cerrar", no "Listo") */
  children: ReactNode;
  /** Muestra el chevron del selector de etapa */
  withChevron?: boolean;
  className?: string;
}

// Etapa del embudo: siempre punto de color + palabra (StageChip).
export function StageChip({ stage, children, withChevron, className }: StageChipProps) {
  return (
    <span className={cn("tf-chip", `tf-chip--${stage}`, className)}>
      <span className="tf-chip-dot" aria-hidden="true" />
      {children}
      {withChevron && <Icon icon={ChevronDown} small />}
    </span>
  );
}

export const TEMP_ICON: Record<TempKey, LucideIcon> = {
  frio: Snowflake,
  tibio: Thermometer,
  caliente: Flame,
};

interface TempChipProps {
  temp: TempKey;
  /** Frio, Tibio o Caliente: el color solo no alcanza */
  children: ReactNode;
  className?: string;
}

// Temperatura del lead segun la IA: icono + palabra (TempChip).
export function TempChip({ temp, children, className }: TempChipProps) {
  return (
    <span className={cn("tf-chip", `tf-chip--${temp}`, className)}>
      <Icon icon={TEMP_ICON[temp]} small />
      {children}
    </span>
  );
}

interface ChipProps {
  /** bot: lo que hizo el bot · neutral: gris · negocio: area Negocio de Metricas */
  tone: "bot" | "neutral" | "negocio";
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}

export function Chip({ tone, icon, children, className }: ChipProps) {
  return (
    <span className={cn("tf-chip", `tf-chip--${tone}`, className)}>
      {icon && <Icon icon={icon} small />}
      {children}
    </span>
  );
}
