"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/tourfy";
import { APP_ROOT_ID, APP_THEME_COOKIE, type AppTheme } from "./theme";

function root() {
  return document.getElementById(APP_ROOT_ID);
}

function currentTheme(): AppTheme {
  return root()?.getAttribute("data-theme") === "light" ? "light" : "dark";
}

// El tema vive en data-theme de la raiz del panel (lo pone el server): se lee
// del DOM y se escucha con un MutationObserver.
function subscribe(onChange: () => void) {
  const el = root();
  if (!el) return () => {};
  const mo = new MutationObserver(onChange);
  mo.observe(el, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

// Copia el tema al <html> (color-scheme y fondo detras del panel) mientras el
// panel esta montado.
export function HtmlTheme({ theme }: { theme: AppTheme }) {
  useEffect(() => {
    const html = document.documentElement;
    const sync = () => (html.dataset.theme = currentTheme());
    sync();
    const stop = subscribe(sync);
    return () => {
      stop();
      delete html.dataset.theme;
    };
  }, [theme]);
  return null;
}

export default function ThemeToggle({ initial }: { initial: AppTheme }) {
  const t = useTranslations("dashboard.theme");
  const theme = useSyncExternalStore(subscribe, currentTheme, () => initial);

  const toggle = () => {
    const next: AppTheme = currentTheme() === "dark" ? "light" : "dark";
    const el = root();
    // Sin transiciones de color a medias: todo cambia junto
    el?.classList.add("tf-theme-switching");
    el?.setAttribute("data-theme", next);
    document.cookie = `${APP_THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    requestAnimationFrame(() => requestAnimationFrame(() => el?.classList.remove("tf-theme-switching")));
  };

  const label = theme === "dark" ? t("light") : t("dark");
  return (
    <Button variant="ghost" size="sm" iconOnly icon={theme === "dark" ? Sun : Moon} onClick={toggle} aria-label={label} title={label} />
  );
}
