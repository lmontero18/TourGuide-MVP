import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Bot } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

interface MessageProps {
  /** client: el turista (izquierda) · bot · agent: una persona del equipo */
  from: "client" | "bot" | "agent";
  children: ReactNode;
  /** Quien escribio: "Bot" o el nombre de la persona. El cliente no lleva. */
  author?: string;
  /** Hora y estado de entrega */
  meta?: ReactNode;
  error?: boolean;
  className?: string;
  style?: CSSProperties;
  bubbleClassName?: string;
}

// Burbuja del chat (ChatBubble). Sin avatares ni colores por agente.
export function Message({ from, children, author, meta, error, className, style, bubbleClassName }: MessageProps) {
  const out = from !== "client";
  return (
    <div className={cn("tf-msg", out ? "tf-msg--out" : "tf-msg--in", className)} style={style}>
      {out && author && (
        <div className={cn("tf-msg-who", from === "bot" && "tf-msg-who--bot")}>
          {from === "bot" && <Icon icon={Bot} small />}
          {author}
        </div>
      )}
      <div
        className={cn(
          "tf-bubble",
          from === "bot" && "tf-bubble--bot",
          from === "agent" && "tf-bubble--agent",
          error && "is-error",
          bubbleClassName,
        )}
      >
        {children}
      </div>
      {meta && <div className={cn("tf-msg-meta", error && "tf-msg-meta--error")}>{meta}</div>}
    </div>
  );
}

interface SystemMessageProps {
  icon?: LucideIcon;
  /** separator para los dias del chat */
  role?: "separator" | "status";
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

// Mensaje de sistema centrado: fechas, traspasos, cierre de la ventana de 24 h.
export function SystemMessage({ icon, role, children, className, style }: SystemMessageProps) {
  return (
    <div className={cn("tf-sys", className)} style={style} role={role}>
      {icon && <Icon icon={icon} small />}
      {children}
    </div>
  );
}
