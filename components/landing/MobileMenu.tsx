"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { Icon } from "@/components/ui/tourfy/Icon";
import { buttonClassName } from "@/components/ui/tourfy/Button";

interface MobileMenuProps {
  openLabel: string;
  closeLabel: string;
  menuLabel: string;
  children: ReactNode;
}

// Menu ☰ (debajo de 1180 px). <details> como en el diseño, mas lo que
// <details> no hace solo: cerrar al tocar un link, con Escape y al tocar afuera.
export function MobileMenu({ openLabel, closeLabel, menuLabel, children }: MobileMenuProps) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const details = ref.current;
    if (!details) return;
    const close = (focusSummary: boolean) => {
      if (!details.open) return;
      details.open = false;
      if (focusSummary) details.querySelector("summary")?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    const onPointer = (e: PointerEvent) => {
      if (!details.contains(e.target as Node)) close(false);
    };
    const onToggle = () => {
      details.querySelector("summary")?.setAttribute("aria-label", details.open ? closeLabel : openLabel);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    details.addEventListener("toggle", onToggle);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      details.removeEventListener("toggle", onToggle);
    };
  }, [openLabel, closeLabel]);

  return (
    <details ref={ref} className="lp-menu lp-only-sm">
      <summary className={buttonClassName({ variant: "secondary", iconOnly: true })} aria-label={openLabel}>
        <span className="lp-menu-open">
          <Icon icon={Menu} />
        </span>
        <span className="lp-menu-close">
          <Icon icon={X} />
        </span>
      </summary>
      <nav
        className="lp-menu-panel tf-card"
        aria-label={menuLabel}
        onClick={(e) => {
          // Tocar un link cierra el menu (el cambio de tema no)
          if ((e.target as HTMLElement).closest("a") && ref.current) ref.current.open = false;
        }}
      >
        {children}
      </nav>
    </details>
  );
}
