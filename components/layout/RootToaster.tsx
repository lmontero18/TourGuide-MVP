"use client";

import { usePathname } from "next/navigation";
import { Toaster } from "sonner";

// Pantallas del panel: tienen su propio Toaster con el design system
// (components/ui/tourfy/Toaster.tsx). Si los dos se montan, cada aviso sale dos veces.
const PANEL = /^\/(conversations|leads|metrics|tours|templates|settings|bookings)(\/|$)/;

// Avisos fuera del panel (login, onboarding, landing): como siempre.
export default function RootToaster() {
  const pathname = usePathname();
  if (PANEL.test(pathname)) return null;
  return <Toaster position="top-right" richColors closeButton />;
}
