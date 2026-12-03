import type { LandingContent } from "@/lib/landing/content";
import { ThemeImage } from "./ThemeImage";

export function Origin({ c }: { c: LandingContent }) {
  const o = c.origin;
  return (
    <section className="lp-wrap lp-sec" aria-label={o.sectionLabel} style={{ paddingBottom: 112 }}>
      <div className="lp-origin tf-card lp-reveal lp-reveal-img" style={{ borderRadius: "var(--radius-2xl)", overflow: "hidden" }}>
        <div style={{ position: "relative", minHeight: 400, overflow: "hidden" }}>
          <ThemeImage
            dark="/landing/origen-noche.jpg"
            light="/landing/origen-dia.jpg"
            altDark={o.imageAltNight}
            altLight={o.imageAltDay}
            sizes="(max-width: 900px) 100vw, 580px"
            style={{ objectFit: "cover", objectPosition: "var(--lp-origin-pos)" }}
          />
        </div>
        <div style={{ padding: 40, display: "flex", flexDirection: "column", gap: 16, justifyContent: "center" }}>
          <span className="overline lp-overline">{o.overline}</span>
          <h2 className="lp-h2" style={{ fontSize: 32, lineHeight: "38px" }}>
            {o.title}
          </h2>
          <p className="body-lg" style={{ margin: 0, color: "var(--text-2)" }}>
            {o.body}
          </p>
        </div>
      </div>
    </section>
  );
}
