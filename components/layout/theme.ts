// Tema del panel: oscuro por defecto (como el diseño), claro con el sol/luna
// del menu. La eleccion va en una cookie que lee el layout del panel en el
// server, asi el HTML llega con el tema puesto y no parpadea. Cookie propia
// (no la de la landing): son dos lugares distintos.
export const APP_ROOT_ID = "tourfy-app";
export const APP_THEME_COOKIE = "tourfy-theme";
export type AppTheme = "dark" | "light";

export function parseAppTheme(value: string | undefined): AppTheme {
  return value === "light" ? "light" : "dark";
}
