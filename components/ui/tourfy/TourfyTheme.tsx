import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { cn } from "@/lib/utils";
import "@/styles/tourfy/tokens.css";
import "@/styles/tourfy/components.css";

interface TourfyThemeProps {
  /** dark | light. Sin valor = oscuro. */
  theme?: "dark" | "light";
  id?: string;
  className?: string;
  children: ReactNode;
}

// Raiz del design system: todo lo que usa tokens (--bg, --surface-*, ...) o
// componentes tf-* tiene que estar adentro. Los tokens no van en :root porque
// la app todavia usa los mismos nombres de variables con otros valores
// (ver styles/tourfy/tokens.css). Carga Geist y Geist Mono con next/font.
export function TourfyTheme({ theme = "dark", id, className, children }: TourfyThemeProps) {
  return (
    <div
      id={id}
      data-theme={theme}
      // El tema elegido se aplica antes de hidratar (ver components/landing/ThemeScript)
      suppressHydrationWarning
      className={cn("tf-theme", GeistSans.variable, GeistMono.variable, className)}
    >
      {children}
    </div>
  );
}
