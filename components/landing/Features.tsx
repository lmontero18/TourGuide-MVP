import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, Bell, CheckCheck, Image as ImageIcon, MapPin, Send } from "lucide-react";
import { Avatar, ButtonPreview, Chip, Icon, Message, StageChip } from "@/components/ui/tourfy";
import type { LandingContent } from "@/lib/landing/content";
import { SectionHeading } from "./SectionHeading";
import { ThemeImage } from "./ThemeImage";

const cardStyle: CSSProperties = {
  padding: 24,
  display: "flex",
  flexDirection: "column",
  gap: 16,
  borderRadius: "var(--radius-2xl)",
  overflow: "hidden",
  position: "relative",
  minWidth: 0,
};

function FeatureCard({ title, body, children, background, ink }: { title: string; body: string; children: ReactNode; background?: ReactNode; ink?: { text: string; text2: string } }) {
  return (
    <article className="tf-card lp-reveal lp-lift" style={cardStyle}>
      {background}
      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 16, flex: 1, color: ink?.text }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <h3 className="section-title" style={{ margin: 0, color: ink?.text }}>
            {title}
          </h3>
          <p className="body" style={{ margin: 0, color: ink?.text2 ?? "var(--text-2)" }}>
            {body}
          </p>
        </div>
        {children}
      </div>
    </article>
  );
}

export function PriceRows({ rows, nowrap }: { rows: { name: string; price: string }[]; nowrap?: boolean }) {
  return (
    <>
      {rows.map((r) => (
        <div
          key={r.name}
          className="tf-row"
          style={{ justifyContent: "space-between", padding: "8px 10px", borderRadius: "var(--radius-md)", background: "var(--surface-3)", flexWrap: nowrap ? "nowrap" : undefined }}
        >
          <span className="caption" style={{ color: "var(--text)" }}>
            {r.name}
          </span>
          <span className="caption tf-num" style={{ color: "var(--text-2)" }}>
            {r.price}
          </span>
        </div>
      ))}
    </>
  );
}

// Alturas de las barras de la nota de voz (decorativas)
const WAVE = [6, 12, 18, 10, 22, 14, 8, 16, 20, 9, 13, 6, 18, 11, 7, 15, 19, 8];

const kanbanCell = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

export function Features({ c }: { c: LandingContent }) {
  const f = c.features;
  return (
    <section className="lp-wrap lp-sec" id="caracteristicas" style={{ display: "flex", flexDirection: "column", gap: 40, paddingBottom: 112 }}>
      <SectionHeading overline={f.overline} title={f.title} />
      <div className="lp-bento">
        {/* 1. Nunca inventa un precio */}
        <FeatureCard title={f.prices.title} body={f.prices.body}>
          <div style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.3fr)", gap: 12, alignItems: "end" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span className="tf-panel-sec-title">{f.prices.ratesLabel}</span>
              <PriceRows rows={f.prices.rates} nowrap />
            </div>
            <div style={{ padding: 12, borderRadius: "var(--radius-lg)", background: "var(--surface-1)", display: "flex", flexDirection: "column", gap: 8 }}>
              <Message from="client" style={{ maxWidth: "95%" }}>
                {f.prices.question}
              </Message>
              <Message from="bot" author={f.prices.bot} style={{ maxWidth: "95%" }}>
                {f.prices.answer}
              </Message>
              <span className="tf-sys" style={{ alignSelf: "flex-start" }}>
                <Icon icon={Bell} small />
                {f.prices.handoff}
              </span>
            </div>
          </div>
        </FeatureCard>

        {/* 2. Le pasa el cliente cuando ya quiere pagar */}
        <FeatureCard title={f.handoff.title} body={f.handoff.body}>
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="lp-toast" style={{ display: "flex", gap: 12, alignItems: "center", padding: 12, borderRadius: "var(--radius-lg)", background: "var(--surface-3)", boxShadow: "var(--shadow-overlay)" }}>
              <Avatar size={32}>{f.handoff.initials}</Avatar>
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <span className="label">{f.handoff.toastTitle}</span>
                <span className="caption" style={{ color: "var(--text-2)" }}>
                  {f.handoff.toastDetail}
                </span>
              </div>
              <ButtonPreview variant="primary" size="sm">
                {f.handoff.toastAction}
              </ButtonPreview>
            </div>
            <div className="tf-row" style={{ gap: 8 }}>
              <Chip tone="bot">{f.handoff.flow[0]}</Chip>
              <Icon icon={ArrowRight} small />
              <Chip tone="neutral">{f.handoff.flow[1]}</Chip>
              <Icon icon={ArrowRight} small />
              <Chip tone="bot">{f.handoff.flow[2]}</Chip>
            </div>
          </div>
        </FeatureCard>

        {/* 3. Contesta en menos de 1 minuto (foto de fondo) */}
        <FeatureCard
          title={f.speed.title}
          body={f.speed.body}
          ink={{ text: "var(--lp-photo-text)", text2: "var(--lp-photo-text-2)" }}
          background={
            <>
              <ThemeImage
                dark="/landing/card-1min-noche.jpg"
                light="/landing/card-1min-dia.jpg"
                sizes="(max-width: 900px) 100vw, 380px"
                className="lp-office"
                style={{ objectFit: "cover", objectPosition: "32% 60%" }}
              />
              <div
                aria-hidden="true"
                style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, var(--lp-photo-fade-1) 0%, var(--lp-photo-fade-2) 16%, var(--lp-photo-fade-3) 30%)" }}
              />
            </>
          }
        >
          <div
            style={{
              marginTop: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 8,
              padding: "14px 16px",
              borderRadius: "var(--radius-lg)",
              background: "var(--lp-photo-glass)",
              border: "1px solid var(--lp-photo-line)",
              WebkitBackdropFilter: "blur(14px)",
              backdropFilter: "blur(14px)",
            }}
          >
            <div className="tf-row" style={{ justifyContent: "space-between" }}>
              <span className="caption" style={{ color: "var(--lp-photo-text-2)" }}>
                {f.speed.queryLabel}
              </span>
              <span className="mono" style={{ color: "var(--lp-photo-text)" }}>
                {f.speed.time}
              </span>
            </div>
            <div className="tf-row" style={{ justifyContent: "space-between" }}>
              <span className="caption" style={{ color: "var(--lp-photo-text-2)" }}>
                {f.speed.replyLabel}
              </span>
              <span className="mono" style={{ color: "var(--lp-photo-text)" }}>
                {f.speed.time}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, paddingTop: 8, borderTop: "1px solid var(--lp-photo-line)" }}>
              <span className="kpi" style={{ color: "var(--lp-photo-text)" }}>
                {f.speed.kpi}
              </span>
              <span className="caption" style={{ color: "var(--lp-photo-text-2)" }}>
                {f.speed.kpiNote}
              </span>
            </div>
          </div>
        </FeatureCard>

        {/* 4. Entiende audios, fotos y ubicaciones */}
        <FeatureCard title={f.media.title} body={f.media.body}>
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="tf-row" style={{ padding: "10px 12px", borderRadius: "var(--radius-lg)", background: "var(--surface-3)", gap: 10, flexWrap: "nowrap" }}>
              <Avatar>
                <Icon icon={Send} small />
              </Avatar>
              <span aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 2, flex: 1 }}>
                {WAVE.map((h, i) => (
                  <i key={i} style={{ display: "block", width: 3, borderRadius: 2, background: "var(--text-2)", height: h }} />
                ))}
              </span>
              <span className="mono" style={{ color: "var(--text-3)" }}>
                {f.media.audioLength}
              </span>
            </div>
            <div className="tf-row" style={{ padding: "10px 12px", borderRadius: "var(--radius-lg)", background: "var(--surface-3)", gap: 10 }}>
              <Icon icon={MapPin} />
              <span className="label" style={{ flex: 1 }}>
                {f.media.hotel}
              </span>
              <Chip tone="bot">{f.media.pickup}</Chip>
            </div>
            <div className="tf-row" style={{ padding: "10px 12px", borderRadius: "var(--radius-lg)", background: "var(--surface-3)", gap: 10 }}>
              <Icon icon={ImageIcon} />
              <span className="label" style={{ flex: 1 }}>
                {f.media.file}
              </span>
              <StageChip stage="listo">{f.media.fileTag}</StageChip>
            </div>
          </div>
        </FeatureCard>

        {/* 5. Recupera al cliente que dejo de responder */}
        <FeatureCard title={f.followUp.title} body={f.followUp.body}>
          <div style={{ marginTop: "auto", padding: 16, borderRadius: "var(--radius-lg)", background: "var(--surface-1)" }}>
            <Message
              from="agent"
              style={{ maxWidth: "100%" }}
              meta={
                <>
                  <Icon icon={CheckCheck} small />
                  {f.followUp.read}
                </>
              }
            >
              <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <b style={{ fontWeight: 600 }}>{f.followUp.templateTitle}</b>
                <span>{f.followUp.templateBody}</span>
              </span>
            </Message>
          </div>
        </FeatureCard>

        {/* 6. Sabe quien pregunto (mini kanban) */}
        <FeatureCard title={f.pipeline.title} body={f.pipeline.body}>
          <div className="lp-kanban" style={{ marginTop: "auto", display: "flex", gap: 8, alignItems: "flex-start" }}>
            {f.pipeline.columns.map((col) => (
              <div key={col.stage} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, borderRadius: "var(--radius-md)", background: "var(--surface-1)" }}>
                <div className="tf-col-bar" style={{ background: `var(--stage-${col.stage})` }} />
                <span className="caption" style={{ color: "var(--text-2)", ...kanbanCell }}>
                  {col.label}
                </span>
                {col.cards.map((card) => (
                  <div key={card.title} style={{ padding: 8, borderRadius: 6, background: "var(--surface-3)", display: "flex", flexDirection: "column", gap: 2 }}>
                    <span className="caption" style={{ color: "var(--text)", ...kanbanCell }}>
                      {card.title}
                    </span>
                    <span className="caption" style={{ color: "var(--text-3)" }}>
                      {card.meta}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </FeatureCard>
      </div>
    </section>
  );
}
