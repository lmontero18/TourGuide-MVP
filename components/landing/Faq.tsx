import { ChevronDown } from "lucide-react";
import { Icon } from "@/components/ui/tourfy";
import type { LandingContent } from "@/lib/landing/content";
import { SectionHeading } from "./SectionHeading";

// Preguntas con <details> nativo: se abren con teclado y sin JS. La primera
// arranca abierta, como en el diseño.
export function Faq({ c }: { c: LandingContent }) {
  const f = c.faq;
  return (
    <section className="lp-wrap lp-sec" id="preguntas" style={{ display: "flex", flexDirection: "column", gap: 32, paddingBottom: 112 }}>
      <SectionHeading overline={f.overline} title={f.title} />
      <div className="tf-card lp-reveal" style={{ borderRadius: "var(--radius-2xl)", overflow: "hidden", maxWidth: 880, margin: "0 auto", width: "100%" }}>
        {f.items.map((item, i) => (
          <details key={item.question} className="lp-faq" open={i === 0}>
            <summary>
              <span className="item-title">{item.question}</span>
              <Icon icon={ChevronDown} small />
            </summary>
            <p className="body" style={{ margin: 0, padding: "0 20px 18px", color: "var(--text-2)" }}>
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
