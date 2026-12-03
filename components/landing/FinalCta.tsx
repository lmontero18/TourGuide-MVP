import { MessageSquare } from "lucide-react";
import { ButtonLink } from "@/components/ui/tourfy";
import { whatsappLink, type LandingContent } from "@/lib/landing/content";
import { Checks } from "./Hero";
import { ThemeImage } from "./ThemeImage";

// Degradado que funde el paisaje con la pagina arriba y abajo
const FADE = "linear-gradient(to bottom, transparent 0%, transparent 22%, rgba(0,0,0,.55) 48%, #000 66%, #000 90%, transparent 100%)";

export function FinalCta({ c }: { c: LandingContent }) {
  const cta = c.cta;
  return (
    <section aria-label={cta.sectionLabel} style={{ position: "relative", overflow: "hidden" }}>
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, WebkitMaskImage: FADE, maskImage: FADE }}>
        <ThemeImage
          dark="/landing/cta-noche.jpg"
          light="/landing/cta-dia.jpg"
          sizes="100vw"
          style={{ objectFit: "cover", objectPosition: "50% 100%" }}
        />
      </div>
      <div
        className="lp-wrap lp-cta-box lp-reveal"
        style={{ position: "relative", padding: "112px 32px 440px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 20 }}
      >
        <h2 className="lp-h2" style={{ maxWidth: 680 }}>
          {cta.title}
        </h2>
        <p className="body-lg" style={{ margin: 0, color: "var(--text-2)", maxWidth: 560 }}>
          {cta.body}
        </p>
        <ButtonLink href={whatsappLink(c.whatsappText.contact)} external variant="primary" size="lg" icon={MessageSquare}>
          {cta.button}
        </ButtonLink>
        <Checks items={cta.checks} shadow="0 1px 10px var(--bg), 0 0 2px var(--bg)" />
      </div>
    </section>
  );
}
