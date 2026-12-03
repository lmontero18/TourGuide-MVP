"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Icon } from "@/components/ui/tourfy/Icon";
import { buttonClassName } from "@/components/ui/tourfy/Button";
import { LANDING_ROOT_ID, LANDING_THEME_KEY, type LandingTheme } from "./theme";

interface ThemeToggleProps {
  toLight: string;
  toDark: string;
  /** button: boton de icono del header · menu: item del menu movil */
  variant: "button" | "menu";
  className?: string;
}

function currentTheme(): LandingTheme {
  return document.getElementById(LANDING_ROOT_ID)?.getAttribute("data-theme") === "light" ? "light" : "dark";
}

// El tema vive en el atributo data-theme de la raiz (lo pone el script inline
// antes de hidratar): se lee del DOM y se escucha con un MutationObserver, asi
// los dos botones (header y menu) se enteran del cambio.
function subscribe(onChange: () => void) {
  const root = document.getElementById(LANDING_ROOT_ID);
  if (!root) return () => {};
  const mo = new MutationObserver(onChange);
  mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

// Cambia data-theme en la raiz de la landing. Los iconos los elige el CSS
// segun el tema (landing.css), asi el primer render coincide con el server.
export function ThemeToggle({ toLight, toDark, variant, className }: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "dark" as LandingTheme);

  const toggle = () => {
    const next: LandingTheme = currentTheme() === "dark" ? "light" : "dark";
    document.getElementById(LANDING_ROOT_ID)?.setAttribute("data-theme", next);
    try {
      localStorage.setItem(LANDING_THEME_KEY, next);
    } catch {
      // Sin storage el tema dura hasta recargar.
    }
  };

  const label = theme === "dark" ? toLight : toDark;
  const icons = (
    <>
      <span className="lp-theme-to-light">
        <Icon icon={Sun} />
      </span>
      <span className="lp-theme-to-dark">
        <Icon icon={Moon} />
      </span>
    </>
  );

  if (variant === "menu") {
    return (
      <button type="button" onClick={toggle} className={className}>
        {icons}
        {label}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={buttonClassName({ variant: "ghost", iconOnly: true, className })}
    >
      {icons}
    </button>
  );
}
