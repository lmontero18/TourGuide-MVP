import { ARENAL_MUNDO_AVENTURA_URL, ECOTERRA_URL, type LandingContent } from "@/lib/landing/content";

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
          <a className="lp-logo" href={ARENAL_MUNDO_AVENTURA_URL} target="_blank" rel="noopener" aria-label={l.arenalLabel} title={l.arenalTitle} style={{ height: 56 }}>
            <span className="lp-logo-arenal" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
