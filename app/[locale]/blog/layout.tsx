import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { TourfyTheme } from "@/components/ui/tourfy";
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/Footer";
import { Reveal } from "@/components/landing/Reveal";
import { LANDING_ROOT_ID, LANDING_THEME_COOKIE, parseLandingTheme } from "@/components/landing/theme";
import { PUBLIC_DEFAULT_LOCALE } from "@/i18n/routing";
import { getLandingContent } from "@/lib/landing/content";
import "@/components/landing/landing.css";
import "@/components/blog/blog.css";

// Blog con el mismo design system, header, footer y tema que la landing
// (el tema elegido en la landing sigue aca: misma cookie).
export default async function BlogLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  // Por ahora los posts existen solo en español: /en/blog no existe (404)
  // hasta que haya posts en ingles. Ver BLOG_LOCALES en lib/seo.ts.
  const { locale } = await params;
  if (locale !== PUBLIC_DEFAULT_LOCALE) notFound();

  const c = getLandingContent(PUBLIC_DEFAULT_LOCALE);
  const theme = parseLandingTheme((await cookies()).get(LANDING_THEME_COOKIE)?.value);

  return (
    <TourfyTheme id={LANDING_ROOT_ID} theme={theme} className="tf-landing">
      <Reveal />
      <a href="#contenido" className="lp-skip tf-btn tf-btn--primary">
        {c.nav.skip}
      </a>
      <div className="bl-top">
        <Header c={c} locale={PUBLIC_DEFAULT_LOCALE} theme={theme} anchorBase="/" />
      </div>
      <main id="contenido">{children}</main>
      <Footer c={c} locale={PUBLIC_DEFAULT_LOCALE} anchorBase="/" />
    </TourfyTheme>
  );
}
