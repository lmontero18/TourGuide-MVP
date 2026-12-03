import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AvatarProps {
  /** Iniciales (o un icono/logo decorativo) */
  children: ReactNode;
  /** Lado en px. Por defecto 24. */
  size?: number;
  className?: string;
  style?: CSSProperties;
}

export function Avatar({ children, size, className, style }: AvatarProps) {
  return (
    <span className={cn("tf-avatar", className)} style={size ? { width: size, height: size, ...style } : style}>
      {children}
    </span>
  );
}
