import { Avatar } from "@/components/ui/tourfy";
import type { LandingContent } from "@/lib/landing/content";
import { SectionHeading } from "./SectionHeading";

export function Testimonials({ c }: { c: LandingContent }) {
  const t = c.testimonials;
  return (
    <section className="lp-wrap lp-sec" aria-label={t.sectionLabel} style={{ display: "flex", flexDirection: "column", gap: 40, paddingBottom: 112 }}>
      <SectionHeading overline={t.overline} title={t.title} />
      <div className="lp-g3">
        {t.items.map((item) => (
          <figure key={item.quote} className="tf-card lp-reveal" style={{ margin: 0, padding: 24, borderRadius: "var(--radius-2xl)", display: "flex", flexDirection: "column", gap: 20 }}>
            <blockquote className="body-lg" style={{ margin: 0, color: "var(--text)" }}>
              “{item.quote}”
            </blockquote>
            <figcaption style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: 12 }}>
              <Avatar size={36}>
                <span className="lp-logo-eco" aria-hidden="true" style={{ width: 20, height: 24 }} />
              </Avatar>
              <span style={{ display: "flex", flexDirection: "column" }}>
                <span className="label">{item.name}</span>
                <span className="caption" style={{ color: "var(--text-3)" }}>
                  {item.role}
                </span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
