import type { ReactNode } from "react";
import { Clock } from "lucide-react";
import { Icon } from "./Icon";

interface WindowNoticeProps {
  title: ReactNode;
  children: ReactNode;
  /** Boton "Enviar plantilla" */
  action?: ReactNode;
}

// Aviso de la ventana de 24 h en lugar del campo de escribir.
export function WindowNotice({ title, children, action }: WindowNoticeProps) {
  return (
    <div className="tf-window" role="status">
      <span className="tf-window-clock" aria-hidden="true">
        <Icon icon={Clock} />
      </span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <span className="label" style={{ lineHeight: "20px" }}>{title}</span>
        <span className="body" style={{ color: "var(--text-2)" }}>{children}</span>
      </div>
      {action}
    </div>
  );
}
