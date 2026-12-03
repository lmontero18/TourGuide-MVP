"use client";

import type { ReactNode } from "react";
import { LOCALE_COOKIE, type Locale } from "@/i18n/config";

interface LocaleLinkProps {
  href: string;
  locale: Locale;
  label: string;
  className?: string;
  children: ReactNode;
}

// Link al otro idioma (/ <-> /en). Igual que components/LocaleToggle: <a> con
// navegacion completa y guarda la cookie para que el panel abra en ese idioma.
export function LocaleLink({ href, locale, label, className, children }: LocaleLinkProps) {
  return (
    <a
      href={href}
      hrefLang={locale}
      aria-label={label}
      className={className}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
      }}
    >
      {children}
    </a>
  );
}
