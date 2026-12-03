import type { CSSProperties, ReactNode } from "react";
import { Check, Phone } from "lucide-react";
import { Avatar, Badge, ButtonPreview, Icon, Tag } from "@/components/ui/tourfy";
import type { LandingContent } from "@/lib/landing/content";
import { PriceRows } from "./Features";
import { SectionHeading } from "./SectionHeading";

const stepStyle: CSSProperties = {
  listStyle: "none",
  padding: 24,
  display: "flex",
  flexDirection: "column",
  gap: 16,
  borderRadius: "var(--radius-2xl)",
  position: "relative",
  minWidth: 0,
};

function Step({ n, title, body, children }: { n: number; title: string; body: string; children: ReactNode }) {
  return (
    <li className="tf-card lp-reveal lp-lift" style={stepStyle}>
      <Badge attention className="lp-step-n">
        {n}
      </Badge>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <h3 className="section-title" style={{ margin: 0 }}>
          {title}
        </h3>
        <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>
          {body}
        </p>
      </div>
      <div style={{ marginTop: "auto" }}>{children}</div>
    </li>
  );
}

export function HowItWorks({ c }: { c: LandingContent }) {
  const h = c.how;
  return (
    <section className="lp-wrap lp-sec" id="como-funciona" style={{ display: "flex", flexDirection: "column", gap: 32, paddingBottom: 112 }}>
      <SectionHeading overline={h.overline} title={h.title} body={h.body} />
      <div style={{ position: "relative" }}>
        <div aria-hidden="true" className="lp-steps-line" style={{ position: "absolute", left: "10%", right: "10%", top: 40, borderTop: "1px dashed var(--border-strong)" }} />
        <ol className="lp-g3" style={{ margin: 0, padding: 0, position: "relative" }}>
          <Step n={1} title={h.step1.title} body={h.step1.body}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <PriceRows rows={h.step1.rates} />
            </div>
          </Step>

          <Step n={2} title={h.step2.title} body={h.step2.body}>
            <div style={{ borderRadius: "var(--radius-lg)", background: "var(--surface-1)", border: "1px solid var(--border)", overflow: "hidden" }}>
              <div className="tf-row" style={{ padding: "10px 12px", gap: 10, flexWrap: "nowrap" }}>
                <Icon icon={Phone} />
                <span style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                  <span className="caption" style={{ color: "var(--text-3)" }}>
                    {h.step2.numberLabel}
                  </span>
                  <span className="mono" style={{ color: "var(--text)" }}>
                    {h.step2.number}
                  </span>
                </span>
                <span className="caption" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text-2)" }}>
                  <span className="lp-live" aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)" }} />
                  {h.step2.online}
                </span>
              </div>
              <div className="tf-row" style={{ padding: "8px 12px", gap: 10, borderTop: "1px solid var(--border)", flexWrap: "nowrap" }}>
                <span style={{ display: "inline-flex" }} aria-hidden="true">
                  {h.step2.teamInitials.map((initials, i) => (
                    <Avatar key={initials} size={24} style={{ fontSize: 10, marginLeft: i === 0 ? 0 : -6, boxShadow: "0 0 0 2px var(--surface-2)" }}>
                      {initials}
                    </Avatar>
                  ))}
                </span>
                <span className="caption" style={{ color: "var(--text-2)" }}>
                  {h.step2.team}
                </span>
              </div>
            </div>
          </Step>

          <Step n={3} title={h.step3.title} body={h.step3.body}>
            <div className="lp-toast" style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 12px", borderRadius: "var(--radius-lg)", background: "var(--surface-3)" }}>
              <Avatar>{h.step3.initials}</Avatar>
              <span className="label" style={{ flex: 1 }}>
                {h.step3.toast}
              </span>
              <ButtonPreview variant="primary" size="sm">
                {h.step3.action}
              </ButtonPreview>
            </div>
          </Step>
        </ol>
      </div>
      <div className="tf-row lp-reveal" style={{ gap: 8, justifyContent: "center" }}>
        {h.tags.map((tag) => (
          <Tag key={tag} icon={Check} className="lp-tag-lg">
            {tag}
          </Tag>
        ))}
      </div>
    </section>
  );
}
