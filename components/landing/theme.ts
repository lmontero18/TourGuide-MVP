// Tema de la landing: oscuro por defecto (como el diseño), con boton para
// cambiarlo. La eleccion se guarda en este navegador. Clave propia (no la del
// panel, "tourfy-theme"): en el panel el default es claro y en la landing oscuro.
export const LANDING_ROOT_ID = "tourfy-landing";
export const LANDING_THEME_KEY = "tourfy-landing-theme";
export type LandingTheme = "dark" | "light";

// Corre antes de pintar (inline, justo despues de abrir la raiz) para que el
// tema guardado no parpadee.
export const THEME_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(LANDING_THEME_KEY)});if(t==="light"||t==="dark")document.getElementById(${JSON.stringify(LANDING_ROOT_ID)}).setAttribute("data-theme",t)}catch(e){}`;
