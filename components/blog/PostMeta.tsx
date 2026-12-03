interface PostMetaProps {
  /** ISO yyyy-mm-dd */
  date: string;
  locale: string;
  readingLabel: string;
  byline?: string;
}

// Fecha · minutos de lectura (· autor) de un articulo.
export function PostMeta({ date, locale, readingLabel, byline }: PostMetaProps) {
  return (
    <div className="caption bl-meta">
      <span>
        <time dateTime={date}>
          {new Date(`${date}T00:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}
        </time>
      </span>
      <span>{readingLabel}</span>
      {byline && <span>{byline}</span>}
    </div>
  );
}
