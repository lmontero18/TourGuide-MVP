"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import { Toaster } from "sonner";

// Avisos fuera del panel (login, onboarding, landing): como siempre. El panel
// tiene su propio Toaster con el design system (components/ui/tourfy/Toaster.tsx):
// si los dos se montan, cada aviso sale dos veces. Se decide por la carpeta
// (dashboard) y no por una lista de rutas, asi una pantalla nueva no se olvida.
export default function RootToaster() {
  const [group] = useSelectedLayoutSegments();
  if (group === "(dashboard)") return null;
  return <Toaster position="top-right" richColors closeButton />;
}
