import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

type AlertTone = "info" | "warning" | "error" | "success" | "neutral";

const TONE_ICON: Record<AlertTone, LucideIcon> = {
  info: Info,
  warning: TriangleAlert,
  error: CircleAlert,
  success: CircleCheck,
  neutral: Info,
};

interface AlertProps {
  tone?: AlertTone;
  icon?: LucideIcon;
  title?: ReactNode;
  children?: ReactNode;
  /** Botones a la derecha */
  actions?: ReactNode;
  className?: string;
}

// Aviso en linea (Alert): titulo = que paso, texto = que hacer.
export function Alert({ tone = "neutral", icon, title, children, actions, className }: AlertProps) {
  return (
    <div
      className={cn("tf-alert", tone !== "neutral" && `tf-alert--${tone}`, className)}
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon icon={icon ?? TONE_ICON[tone]} />
      <div className="tf-alert-body">
        {title && <span className="tf-alert-title">{title}</span>}
        {children && <span className="tf-alert-text">{children}</span>}
      </div>
      {actions && <div className="tf-alert-actions">{actions}</div>}
    </div>
  );
}
