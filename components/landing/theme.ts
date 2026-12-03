// Tema de la landing: oscuro por defecto (como el diseño), con boton para
// cambiarlo. La eleccion va en una cookie que lee el server (page.tsx), asi el
// HTML ya llega con el tema puesto: sin script inline y sin parpadeo, tambien
// al llegar navegando desde el blog. Nombre propio (no el del panel,
// "tourfy-theme"): en el panel el default es claro y en la landing oscuro.
export const LANDING_ROOT_ID = "tourfy-landing";
export const LANDING_THEME_COOKIE = "tourfy-landing-theme";
export type LandingTheme = "dark" | "light";

export function parseLandingTheme(value: string | undefined): LandingTheme {
  return value === "light" ? "light" : "dark";
}
