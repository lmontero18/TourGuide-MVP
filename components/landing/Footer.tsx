import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/routing";
import { WHATSAPP_URL, type LandingContent } from "@/lib/landing/content";

const linkStyle = { textDecoration: "none", color: "var(--text-2)" } as const;
const columnStyle = { display: "flex", flexDirection: "column", gap: 8 } as const;

export function Footer({ c, locale }: { c: LandingContent; locale: Locale }) {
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
            <a href="#caracteristicas" className="body lp-text-link" style={linkStyle}>
              {c.nav.features}
            </a>
            <a href="#como-funciona" className="body lp-text-link" style={linkStyle}>
              {c.nav.how}
            </a>
            <a href="#precios" className="body lp-text-link" style={linkStyle}>
              {c.nav.pricing}
            </a>
            <a href="#preguntas" className="body lp-text-link" style={linkStyle}>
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
      {/* "Tourfy" gigante en relieve que sube al llegar (Reveal.tsx + landing.css) */}
      <div className="lp-wrap lp-reveal lp-wm" aria-hidden="true" style={{ overflow: "hidden", pointerEvents: "none", userSelect: "none" }}>
        <svg viewBox="0 0 1000 178" style={{ display: "block", width: "100%", height: "auto" }} aria-hidden="true">
          <defs>
            <linearGradient id="tf-wm-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "color-mix(in srgb, var(--text) 20%, var(--bg))" }} />
              <stop offset="1" style={{ stopColor: "color-mix(in srgb, var(--text) 4%, var(--bg))" }} />
            </linearGradient>
            <linearGradient id="tf-wm-edge" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "color-mix(in srgb, var(--text) 45%, var(--bg))" }} />
              <stop offset="0.8" style={{ stopColor: "color-mix(in srgb, var(--text) 8%, var(--bg))" }} />
            </linearGradient>
          </defs>
          <text
            className="lp-wm-edge"
            x="2"
            y="235.5"
            textLength="996"
            lengthAdjust="spacingAndGlyphs"
            style={{ fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 318, letterSpacing: "-0.02em", fill: "url(#tf-wm-edge)" }}
          >
            Tourfy
          </text>
          <text
            x="2"
            y="238"
            textLength="996"
            lengthAdjust="spacingAndGlyphs"
            style={{ fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 318, letterSpacing: "-0.02em", fill: "url(#tf-wm-fill)" }}
          >
            Tourfy
          </text>
        </svg>
      </div>
    </footer>
  );
}
