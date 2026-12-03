import { cookies } from "next/headers";
import { TourfyTheme } from "@/components/ui/tourfy";
import DashboardShell from "@/components/layout/DashboardShell";
import { APP_ROOT_ID, APP_THEME_COOKIE, parseAppTheme } from "@/components/layout/theme";
import "@/styles/tourfy/app.css";

// Raiz del panel: tokens del design system (.tf-theme) y el tema guardado en
// la cookie, asi el primer HTML ya sale oscuro o claro sin parpadeo.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const theme = parseAppTheme((await cookies()).get(APP_THEME_COOKIE)?.value);
  return (
    <TourfyTheme id={APP_ROOT_ID} theme={theme} className="tf-app">
      <DashboardShell theme={theme}>{children}</DashboardShell>
    </TourfyTheme>
  );
}
