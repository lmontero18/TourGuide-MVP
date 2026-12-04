import type { CSSProperties, ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CardProps {
  as?: ElementType;
  /** Con padding y titulo en mayusculas (tarjetas de Metricas) */
  title?: ReactNode;
  /** Accion a la derecha del titulo */
  action?: ReactNode;
  padded?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  id?: string;
  "aria-label"?: string;
}

// Tarjeta generica (Card): superficie 2, borde sutil, radio lg.
export function Card({ as: Tag = "div", title, action, padded = !!title, className, style, children, ...rest }: CardProps) {
  return (
    <Tag className={cn("tf-card", padded && "tf-card-pad", className)} style={style} {...rest}>
      {(title || action) && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          {title && <h2 className="tf-card-title">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </Tag>
  );
}
