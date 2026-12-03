import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface IconProps {
  icon: LucideIcon;
  /** 14 px (chips y metadatos). Por defecto 16 px (botones, menu, inputs). */
  small?: boolean;
  className?: string;
}

// Iconos Lucide de linea 1.5 px (design system: "Iconografia"). Siempre
// decorativos: el texto de al lado dice que es.
export function Icon({ icon: LucideIcon, small, className }: IconProps) {
  return (
    <LucideIcon
      className={cn(small ? "tf-ic-sm" : "tf-ic", className)}
      strokeWidth={1.5}
      aria-hidden="true"
      focusable="false"
    />
  );
}
