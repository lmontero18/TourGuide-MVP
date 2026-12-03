interface SectionHeadingProps {
  overline: string;
  title: string;
  body?: string;
}

// Rotulo + titulo (+ bajada) centrados, como abre cada seccion del diseño.
export function SectionHeading({ overline, title, body }: SectionHeadingProps) {
  return (
    <div
      className="lp-reveal"
      style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 680, alignItems: "center", textAlign: "center", margin: "0 auto" }}
    >
      <span className="overline lp-overline">{overline}</span>
      <h2 className="lp-h2">{title}</h2>
      {body && (
        <p className="body-lg" style={{ margin: 0, color: "var(--text-2)" }}>
          {body}
        </p>
      )}
    </div>
  );
}
