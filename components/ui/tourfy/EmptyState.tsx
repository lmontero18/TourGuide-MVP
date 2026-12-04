import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "./Icon";

interface EmptyStateProps {
  icon: LucideIcon;
  title: ReactNode;
  children?: ReactNode;
  /** Boton principal (Crear plantilla) */
  action?: ReactNode;
}

// Estado vacio: que falta, por que importa y el boton para resolverlo.
export function EmptyState({ icon, title, children, action }: EmptyStateProps) {
  return (
    <div className="tf-empty">
      <div className="tf-empty-icon">
        <Icon icon={icon} />
      </div>
      <h2 className="tf-empty-title" style={{ margin: 0 }}>
        {title}
      </h2>
      {children && <p className="tf-empty-text" style={{ margin: 0 }}>{children}</p>}
      {action && <div className="tf-row" style={{ justifyContent: "center" }}>{action}</div>}
    </div>
  );
}
