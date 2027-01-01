import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { JsonLd } from "@/components/seo/JsonLd";
import { TourfyTheme } from "@/components/ui/tourfy";
import type { Locale } from "@/i18n/config";
import { getLandingContent } from "@/lib/landing/content";
import { getBotMessagesAnswered } from "@/lib/landing/stats";
import {
  ORGANIZATION_ID,
  SITE_URL,
  organizationJsonLd,
  pageMetadata,
} from "@/lib/seo";
import { AnnouncementBar, Header } from "@/components/landing/Header";
import { Hero, HeroBackground } from "@/components/landing/Hero";
import { ClientLogos } from "@/components/landing/ClientLogos";
import { Features } from "@/components/landing/Features";
import { Testimonials } from "@/components/landing/Testimonials";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Stats } from "@/components/landing/Stats";
import { Origin } from "@/components/landing/Origin";
import { Pricing, SHOW_PRICING } from "@/components/landing/Pricing";
import { Faq } from "@/components/landing/Faq";
import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";
import { Reveal } from "@/components/landing/Reveal";
import { LANDING_ROOT_ID, LANDING_THEME_COOKIE, parseLandingTheme } from "@/components/landing/theme";
import "@/components/landing/landing.css";

// Landing de Tourfy con el design system (docs/design/tourfy-landing-handoff).
// Textos en lib/landing/content.ts. Todo es Server Component salvo Reveal,
// el menu movil, el boton de tema y el link de idioma.

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const c = getLandingContent(locale);
  const meta = pageMetadata({
    title: c.meta.title,
    description: c.meta.description,
    path: "/",
    lang: locale,
  });
  // La imagen al compartir (public/og) la pone pageMetadata para todas las paginas.
  return meta;
}

// Datos para buscadores y herramientas que leen la web: quien es Tourfy, de
// donde es, a quien atiende y que hace el producto.
const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    organizationJsonLd,
    {
      "@type": "SoftwareApplication",
      name: "Tourfy",
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description:
        "Responde el WhatsApp de agencias de tours en Costa Rica en español e inglés.",
      publisher: { "@id": ORGANIZATION_ID },
      // Los mismos precios que se ven en la pagina (lib/landing/content.ts)
      ...(SHOW_PRICING
        ? {
            offers: getLandingContent("es").pricing.plans.map((plan) => ({
              "@type": "Offer",
              name: plan.name,
              price: plan.price.replace("$", ""),
              priceCurrency: "USD",
              url: `${SITE_URL}/#precios`,
            })),
          }
        : {}),
    },
  ],
};

export default async function LandingPage() {
  const locale = (await getLocale()) as Locale;
  const c = getLandingContent(locale);
  const botMessages = await getBotMessagesAnswered();
  const theme = parseLandingTheme((await cookies()).get(LANDING_THEME_COOKIE)?.value);

  return (
    <TourfyTheme id={LANDING_ROOT_ID} theme={theme} className="tf-landing">
      <JsonLd data={homeJsonLd} />
      <Reveal />
      <a href="#contenido" className="lp-skip tf-btn tf-btn--primary">
        {c.nav.skip}
      </a>

      <AnnouncementBar c={c} locale={locale} />

      {/* El paisaje del hero queda detras del header y del hero */}
      <div style={{ position: "relative" }}>
        <HeroBackground />
        <div style={{ position: "relative" }}>
          <Header c={c} locale={locale} theme={theme} />
          <main id="contenido">
            <Hero c={c} />
            <ClientLogos c={c} />
            <Features c={c} />
            <Testimonials c={c} />
            <HowItWorks c={c} />
            <Stats c={c} locale={locale} botMessages={botMessages} />
            <Origin c={c} />
            {SHOW_PRICING && <Pricing c={c} />}
            <Faq c={c} />
            <FinalCta c={c} />
          </main>
        </div>
      </div>

      <Footer c={c} locale={locale} />
    </TourfyTheme>
  );
}
