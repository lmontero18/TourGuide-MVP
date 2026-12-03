import { Check, MapPin, MessageSquare } from "lucide-react";
import { ButtonLink, Icon } from "@/components/ui/tourfy";
import { whatsappLink, type LandingContent } from "@/lib/landing/content";
import { HeroMockup } from "./HeroMockup";
import { ThemeImage } from "./ThemeImage";

export function Checks({ items, shadow, className }: { items: string[]; shadow?: string; className?: string }) {
  return (
    <div className={`tf-row lp-checks ${className ?? ""}`} style={{ justifyContent: "center", gap: 20, textShadow: shadow }}>
      {items.map((item) => (
        <span key={item} className="tf-row body" style={{ color: "var(--text-2)" }}>
          <Icon icon={Check} small />
          {item}
        </span>
      ))}
    </div>
  );
}

// Fondo del hero (paisaje noche/dia con zoom de entrada). Va detras del header
// y del hero, por eso lo monta la pagina en el contenedor de los dos.
export function HeroBackground() {
  return (
    <div aria-hidden="true" style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 1100 }}>
      {/* El zoom va en el contenedor y no en las imagenes: al cambiar de tema
          la imagen pasa de display:none a block y la animacion se repetiria. */}
      <div className="lp-zoom" style={{ position: "absolute", inset: 0 }}>
        <ThemeImage
          dark="/landing/hero-noche.jpg"
          light="/landing/hero-dia.jpg"
          sizes="100vw"
          priority
          style={{ objectFit: "cover", objectPosition: "50% 100%" }}
        />
      </div>
      <div style={{ position: "absolute", inset: 0, background: "var(--lp-hero-shade)" }} />
    </div>
  );
}

export function Hero({ c }: { c: LandingContent }) {
  const h = c.hero;
  return (
    <section aria-label={h.sectionLabel} style={{ paddingBottom: 96 }}>
      <div
        className="lp-wrap lp-hero-pad"
        style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 24, paddingTop: 56 }}
      >
        <span
          className="lp-in lp-d1"
          style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "4px 12px 4px 4px", borderRadius: "var(--radius-full)", background: "var(--surface-2)", border: "1px solid var(--border-strong)" }}
        >
          <span className="tf-chip tf-chip--reservado">
            <Icon icon={MapPin} small />
            {h.badge}
          </span>
          <span className="label" style={{ color: "var(--text-2)" }}>
            {h.eyebrow}
          </span>
        </span>
        <h1 className="lp-h1 lp-in lp-d2" style={{ maxWidth: 860 }}>
          {h.title}
        </h1>
        <p className="body-lg lp-in lp-d3" style={{ margin: 0, maxWidth: 640, color: "var(--text-2)", fontSize: 17, lineHeight: "27px" }}>
          {h.subtitle}
        </p>
        <div className="tf-row lp-in lp-d4 lp-btns" style={{ justifyContent: "center" }}>
          <ButtonLink href={whatsappLink(c.whatsappText.demo)} external variant="primary" size="lg" icon={MessageSquare}>
            {h.primaryCta}
          </ButtonLink>
          <ButtonLink href="#como-funciona" variant="secondary" size="lg" style={{ background: "var(--surface-2)" }}>
            {h.secondaryCta}
          </ButtonLink>
        </div>
      </div>

      <div className="lp-wrap lp-mock-pad" style={{ display: "flex", justifyContent: "center", paddingTop: 200, maxWidth: 1320 }}>
        <HeroMockup c={c} />
      </div>
    </section>
  );
}
