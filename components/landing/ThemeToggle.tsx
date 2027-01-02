"use client";

import { useSyncExternalStore, type MouseEvent } from "react";
import { Moon, Sun } from "lucide-react";
import { Icon } from "@/components/ui/tourfy/Icon";
import { buttonClassName } from "@/components/ui/tourfy/Button";
import { LANDING_ROOT_ID, LANDING_THEME_COOKIE, type LandingTheme } from "./theme";

interface ThemeToggleProps {
  /** Tema con el que renderizo el server (cookie) */
  initial: LandingTheme;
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

// Tema de la landing para lo que no alcanza con CSS (la demo del hero).
export const useLandingTheme = () => useSyncExternalStore(subscribe, currentTheme, () => "dark" as LandingTheme);

function root() {
  return document.getElementById(LANDING_ROOT_ID);
}

// Imagenes del otro tema: son lazy y con display:none, asi que el navegador
// no las bajo. Se piden cuando el usuario apunta al boton, para que al hacer
// clic ya esten y no aparezcan de golpe.
function preloadTheme(theme: LandingTheme) {
  root()
    ?.querySelectorAll<HTMLImageElement>(theme === "light" ? "img.lp-img-light" : "img.lp-img-dark")
    .forEach((img) => {
      if (img.loading === "lazy") img.loading = "eager";
    });
}

// Espera a que esten listas las imagenes del tema nuevo que se ven en pantalla
// (como mucho 300 ms, para que el clic nunca se sienta trabado).
async function imagesReady(theme: LandingTheme) {
  const imgs = Array.from(
    root()?.querySelectorAll<HTMLImageElement>(theme === "light" ? "img.lp-img-light" : "img.lp-img-dark") ?? [],
  ).filter((img) => {
    const box = img.parentElement?.getBoundingClientRect();
    return box && box.bottom > 0 && box.top < window.innerHeight;
  });
  const decoded = Promise.all(imgs.map((img) => img.decode().catch(() => undefined)));
  await Promise.race([decoded, new Promise((r) => setTimeout(r, 300))]);
}

function applyTheme(next: LandingTheme) {
  root()?.setAttribute("data-theme", next);
  // Un año; la lee page.tsx en el proximo pedido
  document.cookie = `${LANDING_THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
}

// Cambia data-theme en la raiz de la landing. Con View Transitions el tema
// nuevo entra como un circulo que crece desde el boton; sin soporte (o con
// movimiento reducido) cambia de una, sin transiciones a medias de colores.
// Los iconos los elige el CSS segun el tema, asi el primer render coincide
// con el server.
export function ThemeToggle({ initial, toLight, toDark, variant, className }: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => initial);
  const other: LandingTheme = theme === "dark" ? "light" : "dark";

  const toggle = async (event: MouseEvent<HTMLButtonElement>) => {
    const next: LandingTheme = currentTheme() === "dark" ? "light" : "dark";
    const el = root();
    // Antes del await: despues React ya solto event.currentTarget
    const btn = event.currentTarget.getBoundingClientRect();
    preloadTheme(next);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!document.startViewTransition || reduced) {
      // Sin animacion: se apagan las transiciones de color un instante para
      // que todo cambie junto.
      el?.classList.add("lp-theme-switching");
      applyTheme(next);
      requestAnimationFrame(() => requestAnimationFrame(() => el?.classList.remove("lp-theme-switching")));
      return;
    }

    await imagesReady(next);
    const x = btn.left + btn.width / 2;
    const y = btn.top + btn.height / 2;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    el?.classList.add("lp-theme-switching");
    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 650, easing: "cubic-bezier(.22, 1, .36, 1)", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => undefined);
    transition.finished.finally(() => el?.classList.remove("lp-theme-switching"));
  };

  const prefetch = () => preloadTheme(other);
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
      <button type="button" onClick={toggle} onPointerEnter={prefetch} onFocus={prefetch} className={className}>
        {icons}
        {label}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      onPointerEnter={prefetch}
      onFocus={prefetch}
      aria-label={label}
      title={label}
      className={buttonClassName({ variant: "ghost", iconOnly: true, className })}
    >
      {icons}
    </button>
  );
}
