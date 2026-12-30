import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { TourfyTheme } from "@/components/ui/tourfy";
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/Footer";
import { Reveal } from "@/components/landing/Reveal";
import { LANDING_ROOT_ID, LANDING_THEME_COOKIE, parseLandingTheme } from "@/components/landing/theme";
import { localizedPath } from "@/i18n/routing";
import type { Locale } from "@/i18n/config";
import { getLandingContent } from "@/lib/landing/content";
import "@/components/landing/landing.css";
import "@/components/blog/blog.css";

// Marco de las paginas publicas que no son la home (blog, terminos,
// privacidad, borrar datos): mismo design system, header, footer y tema que
// la landing (misma cookie). Los links del menu llevan a las secciones de la home.
export async function PublicShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const c = getLandingContent(locale);
  const theme = parseLandingTheme((await cookies()).get(LANDING_THEME_COOKIE)?.value);
  const home = localizedPath("/", locale);

  return (
    <TourfyTheme id={LANDING_ROOT_ID} theme={theme} className="tf-landing">
      <Reveal />
      <a href="#contenido" className="lp-skip tf-btn tf-btn--primary">
        {c.nav.skip}
      </a>
      <div className="bl-top">
        <Header c={c} locale={locale} theme={theme} anchorBase={home} />
      </div>
      <main id="contenido">{children}</main>
      <Footer c={c} locale={locale} anchorBase={home} />
    </TourfyTheme>
  );
}
