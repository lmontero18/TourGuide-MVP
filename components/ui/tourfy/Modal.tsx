"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Botones de abajo a la derecha: secundaria + primaria */
  footer?: ReactNode;
  /** Etiqueta del boton de cerrar (X) */
  closeLabel: string;
  wide?: boolean;
}

// Modal (dialogo): se cierra con Esc, con la X o tocando afuera. Lleva el foco
// adentro al abrir y lo devuelve al cerrar.
export function Modal({ open, onClose, title, description, children, footer, closeLabel, wide }: ModalProps) {
  const titleId = useId();
  const descId = useId();
  const ref = useRef<HTMLDivElement>(null);
  // onClose suele llegar como funcion nueva en cada render: si fuera
  // dependencia del efecto de abajo, cada render devolveria el foco al primer
  // campo (y el navegador reabre sus sugerencias de autocompletar).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>(
      "input, select, textarea, button:not([data-modal-close]), [href], [tabindex]:not([tabindex='-1'])",
    );
    (first ?? ref.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="tf-overlay tf-overlay--fixed" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn("tf-modal", wide && "tf-modal--wide")}
      >
        <div className="tf-modal-head">
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <h2 id={titleId} className="section-title" style={{ margin: 0 }}>
              {title}
            </h2>
            {description && (
              <p id={descId} className="body" style={{ margin: 0, color: "var(--text-2)" }}>
                {description}
              </p>
            )}
          </div>
          <Button variant="ghost" size="sm" iconOnly icon={X} aria-label={closeLabel} onClick={onClose} data-modal-close />
        </div>
        {children && <div className="tf-modal-body">{children}</div>}
        {footer && <div className="tf-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
