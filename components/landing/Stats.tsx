import type { LandingContent } from "@/lib/landing/content";
import { SectionHeading } from "./SectionHeading";

interface StatsProps {
  c: LandingContent;
  locale: string;
  /** Mensajes contestados por el bot (lib/landing/stats.ts); null = cifra fija */
  botMessages: number | null;
}

export function Stats({ c, locale, botMessages }: StatsProps) {
  const s = c.stats;
  const format = new Intl.NumberFormat(locale === "es" ? "es-CR" : "en-US");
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
            <span className="kpi tf-num">
              {item.live === "botMessages" && botMessages != null ? format.format(botMessages) : item.value}
            </span>
            <span className="body" style={{ color: "var(--text-2)" }}>
              {item.label}
            </span>
            {item.source && (
              <a
                href={item.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="caption lp-text-link"
                style={{ marginTop: 4, color: "var(--text-3)" }}
              >
                {item.source.text}
              </a>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
