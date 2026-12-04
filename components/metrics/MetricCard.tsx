"use client";

import { useTranslations } from "next-intl";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Delta, Icon, Kpi } from "@/components/ui/tourfy";

interface MetricCardProps {
  label: string;
  value: number | string;
  change?: string;
  positive?: boolean;
  // Texto gris en lugar del delta (ej. "sin datos del período anterior").
  note?: string;
  // Definición de la métrica, visible al pasar el mouse por el label.
  hint?: string;
  icon?: LucideIcon;
  primary?: boolean;
}

// Numero grande de Metricas (Kpi del design system).
export default function MetricCard({ label, value, change, positive, note, hint, icon, primary }: MetricCardProps) {
  const t = useTranslations("dashboard.metrics");
  return (
    <Kpi
      primary={primary}
      icon={icon}
      label={<span title={hint} style={hint ? { cursor: "help", textDecoration: "underline dotted", textUnderlineOffset: 4 } : undefined}>{label}</span>}
      value={value}
      delta={
        change ? (
          <Delta direction={positive ? "up" : "down"}>
            <Icon icon={positive ? ArrowUpRight : ArrowDownRight} small />
            {change.replace("-", "")}
          </Delta>
        ) : undefined
      }
      foot={change ? t("change") : note}
    />
  );
}
