import { Check } from "lucide-react";
import { ButtonLink, Icon, Tag } from "@/components/ui/tourfy";
import { whatsappLink, type LandingContent } from "@/lib/landing/content";
import { SectionHeading } from "./SectionHeading";

// Precios escondidos de la landing (17/12/2026): se dan en la demo. La seccion
// y los links "Precios" del header y del footer vuelven al poner true.
export const SHOW_PRICING = false;

const narrow = { maxWidth: 880, margin: "0 auto", width: "100%", boxSizing: "border-box" } as const;

export function Pricing({ c }: { c: LandingContent }) {
  const p = c.pricing;
  return (
    <section className="lp-wrap lp-sec" id="precios" style={{ display: "flex", flexDirection: "column", gap: 24, paddingBottom: 112 }}>
      <SectionHeading overline={p.overline} title={p.title} />

      <div
        className="tf-card lp-reveal lp-roi"
        role="note"
        style={{ ...narrow, padding: "20px 24px", borderRadius: "var(--radius-xl)", display: "grid", gridTemplateColumns: "repeat(3, auto) 1fr", gap: "12px 20px", alignItems: "center" }}
      >
        {p.roi.items.map((item) => (
          <div key={item.label} style={{ display: "flex", flexDirection: "column" }}>
            <span className="caption" style={{ color: "var(--text-3)" }}>
              {item.label}
            </span>
            <span className="kpi-sm tf-num">{item.value}</span>
          </div>
        ))}
        <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>
          {p.roi.note}
        </p>
      </div>

      <div className="lp-g2" style={narrow}>
        {p.plans.map((plan) => (
          <article
            key={plan.id}
            className="tf-card lp-reveal lp-lift"
            style={{ padding: 28, display: "flex", flexDirection: "column", gap: 20, borderRadius: "var(--radius-2xl)", boxShadow: plan.highlighted ? "0 0 0 1px var(--accent)" : undefined }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <h3 className="section-title" style={{ margin: 0 }}>
                {plan.name}
              </h3>
              <span className="body" style={{ color: "var(--text-2)" }}>
                {plan.description}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <span className="tf-kpi-num" style={{ fontSize: 44, lineHeight: "52px" }}>
                {plan.price}
              </span>
              <span className="body" style={{ color: "var(--text-2)" }}>
                {plan.period}
              </span>
            </div>
            <ul style={{ display: "flex", flexDirection: "column", gap: 10, margin: 0, padding: 0, listStyle: "none" }}>
              {plan.features.map((feature) => (
                <li key={feature} className="tf-row body" style={{ color: "var(--text-2)" }}>
                  <Icon icon={Check} small />
                  {feature}
                </li>
              ))}
            </ul>
            <ButtonLink
              href={whatsappLink(plan.whatsappText)}
              external
              variant={plan.highlighted ? "primary" : "secondary"}
              size="lg"
              style={{ marginTop: "auto" }}
            >
              {plan.cta}
            </ButtonLink>
          </article>
        ))}
      </div>

      <div className="tf-card lp-reveal lp-promise" style={{ ...narrow, borderRadius: "var(--radius-xl)", display: "grid", gridTemplateColumns: `repeat(${p.promises.length}, minmax(0,1fr))` }}>
        {p.promises.map((item, i) => (
          <div key={item.label} style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 4, borderLeft: i === 0 ? undefined : "1px solid var(--border)" }}>
            <span className="kpi-sm tf-num">{item.value}</span>
            <span className="label">{item.label}</span>
            <span className="caption" style={{ color: "var(--text-3)" }}>
              {item.note}
            </span>
          </div>
        ))}
      </div>

      <div className="lp-reveal" style={{ ...narrow, padding: "16px 20px", borderRadius: "var(--radius-xl)", border: "1px dashed var(--border-strong)", display: "flex", flexDirection: "column", gap: 10 }}>
        <span className="label">{p.roadmapTitle}</span>
        <div className="tf-row">
          {p.roadmap.map((item) => (
            <Tag key={item}>{item}</Tag>
          ))}
        </div>
      </div>

      <p className="caption" style={{ color: "var(--text-3)", textAlign: "center", margin: 0 }}>
        {p.footnote}
      </p>
    </section>
  );
}
