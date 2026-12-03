import type { LandingContent } from "@/lib/landing/content";
import { SectionHeading } from "./SectionHeading";

export function Stats({ c }: { c: LandingContent }) {
  const s = c.stats;
  return (
    <section className="lp-wrap lp-sec" aria-label={s.sectionLabel} style={{ display: "flex", flexDirection: "column", gap: 32, paddingBottom: 112 }}>
      <SectionHeading overline={s.overline} title={s.title} />
      <div className="tf-card lp-g4 lp-reveal" style={{ borderRadius: "var(--radius-2xl)" }}>
        {s.items.map((item, i) => (
          <div
            key={item.label}
            className="lp-stat"
            style={{ display: "flex", flexDirection: "column", gap: 4, padding: "20px 24px", borderLeft: i === 0 ? undefined : "1px solid var(--border)" }}
          >
            <span className="kpi tf-num">{item.value}</span>
            <span className="body" style={{ color: "var(--text-2)" }}>
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
