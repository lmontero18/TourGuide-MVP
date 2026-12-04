import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Toaster, TourfyTheme } from "@/components/ui/tourfy";
import DashboardShell from "@/components/layout/DashboardShell";
import { APP_ROOT_ID, APP_THEME_COOKIE, parseAppTheme } from "@/components/layout/theme";
import { createClient } from "@/lib/supabase/server";
import "@/styles/tourfy/app.css";

// Deploy de prueba del rediseño (URL aparte con datos de prod): con
// PANEL_BETA_ONLY=1 solo entran las orgs beta; el resto vuelve a www. En
// www.tourfy.app la variable no existe y no cambia nada.
async function requireBetaOrg() {
  if (process.env.PANEL_BETA_ONLY !== "1") return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return; // el proxy ya manda a /login
  const { data } = await supabase.from("users").select("organizations(is_beta)").eq("id", user.id).single();
  const org = data?.organizations as unknown as { is_beta: boolean | null } | { is_beta: boolean | null }[] | null;
  const isBeta = Array.isArray(org) ? org[0]?.is_beta : org?.is_beta;
  if (!isBeta) redirect("https://www.tourfy.app/conversations");
}

// Raiz del panel: tokens del design system (.tf-theme) y el tema guardado en
// la cookie, asi el primer HTML ya sale oscuro o claro sin parpadeo.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireBetaOrg();
  const theme = parseAppTheme((await cookies()).get(APP_THEME_COOKIE)?.value);
  return (
    <TourfyTheme id={APP_ROOT_ID} theme={theme} className="tf-app">
      <DashboardShell theme={theme}>{children}</DashboardShell>
      <Toaster theme={theme} />
    </TourfyTheme>
  );
}
