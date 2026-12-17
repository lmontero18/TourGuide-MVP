import type { CSSProperties } from "react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/routing";
import { WHATSAPP_URL, type LandingContent } from "@/lib/landing/content";
import { SHOW_PRICING } from "./Pricing";

const linkStyle = { textDecoration: "none", color: "var(--text-2)" } as const;
const columnStyle = { display: "flex", flexDirection: "column", gap: 8 } as const;

interface FooterProps {
  c: LandingContent;
  locale: Locale;
  /** Prefijo de las anclas: "" en la landing, la home en otras paginas (blog) */
  anchorBase?: string;
}

export function Footer({ c, locale, anchorBase = "" }: FooterProps) {
  const f = c.footer;
  return (
    <footer style={{ borderTop: "1px solid var(--border)", overflow: "hidden" }}>
      <div className="lp-wrap lp-foot" style={{ display: "flex", justifyContent: "space-between", gap: 32, flexWrap: "wrap", paddingTop: 40, paddingBottom: 40 }}>
        <div className="lp-reveal" style={{ ...columnStyle, maxWidth: 360 }}>
          <span style={{ font: "600 18px/24px var(--font-sans)" }}>Tourfy</span>
          <span className="body" style={{ color: "var(--text-2)" }}>
            {f.tagline}
          </span>
          <span className="tf-row caption" style={{ color: "var(--text-3)" }}>
            <span className="tf-chip-dot" aria-hidden="true" style={{ background: "var(--success)" }} />
            {f.status}
          </span>
        </div>
        <div style={{ display: "flex", gap: 48, flexWrap: "wrap" }}>
          <nav className="lp-reveal" aria-label={f.product} style={columnStyle}>
            <span className="overline lp-overline">{f.product}</span>
            <a href={`${anchorBase}#caracteristicas`} className="body lp-text-link" style={linkStyle}>
              {c.nav.features}
            </a>
            <a href={`${anchorBase}#como-funciona`} className="body lp-text-link" style={linkStyle}>
              {c.nav.how}
            </a>
            {SHOW_PRICING && (
              <a href={`${anchorBase}#precios`} className="body lp-text-link" style={linkStyle}>
                {c.nav.pricing}
              </a>
            )}
            <a href={`${anchorBase}#preguntas`} className="body lp-text-link" style={linkStyle}>
              {c.nav.faq}
            </a>
          </nav>
          <nav className="lp-reveal" aria-label={f.contact} style={columnStyle}>
            <span className="overline lp-overline">{f.contact}</span>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="body lp-text-link" style={linkStyle}>
              {f.whatsapp}
            </a>
            <a href={`mailto:${f.email}`} className="body lp-text-link" style={linkStyle}>
              {f.email}
            </a>
          </nav>
          <nav className="lp-reveal" aria-label={f.legal} style={columnStyle}>
            <span className="overline lp-overline">{f.legal}</span>
            <Link href={localizedPath("/terms", locale)} className="body lp-text-link" style={linkStyle}>
              {f.terms}
            </Link>
            <Link href={localizedPath("/privacy", locale)} className="body lp-text-link" style={linkStyle}>
              {f.privacy}
            </Link>
            <Link href={localizedPath("/data-deletion", locale)} className="body lp-text-link" style={linkStyle}>
              {f.dataDeletion}
            </Link>
          </nav>
        </div>
      </div>
      <div className="lp-wrap caption lp-copy lp-reveal" style={{ color: "var(--text-3)", paddingBottom: 32 }}>
        {f.copyright}
      </div>
      {/* "Tourfy" gigante en relieve: las letras suben una por una al llegar
          (Reveal.tsx pone .is-in). El relieve
          es text-shadow de cada letra, asi se ve 3D desde el primer cuadro. */}
      <div className="lp-wrap lp-reveal lp-wm" aria-hidden="true">
        <div className="lp-wm-word">
          {"Tourfy".split("").map((letter, i) => (
            <span key={i} className="lp-wm-l" style={{ "--i": i } as CSSProperties}>
              {letter}
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
}
