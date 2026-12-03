import { ECOTERRA_URL, type LandingContent } from "@/lib/landing/content";

export function ClientLogos({ c }: { c: LandingContent }) {
  const l = c.logos;
  return (
    <section className="lp-wrap lp-reveal" aria-label={l.sectionLabel} style={{ paddingBottom: 96 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <span className="label" style={{ color: "var(--text-3)" }}>
          {l.title}
        </span>
        <div className="lp-logos">
          <a className="lp-logo" href={ECOTERRA_URL} target="_blank" rel="noopener" aria-label={l.ecoterraLabel} title={l.ecoterraTitle} style={{ height: 56 }}>
            <span className="lp-logo-eco" aria-hidden="true" />
          </a>
          {Array.from({ length: l.slots }, (_, i) => (
            <div key={i} className="lp-logo-slot" aria-hidden="true">
              <span className="caption">{l.slot}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
