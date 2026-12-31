"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";

// Lo que se usa de emojibase-data (sus tipos piden otro paquete).
interface CompactEmoji {
  unicode: string;
  label: string;
  group?: number;
  tags?: string[];
}

// Grupos de emojibase (el 2 son los tonos de piel sueltos: no se muestra).
const GROUPS = [
  { id: 0, key: "smileys", icon: "😀" },
  { id: 1, key: "people", icon: "👋" },
  { id: 3, key: "nature", icon: "🐻" },
  { id: 4, key: "food", icon: "🍔" },
  { id: 5, key: "travel", icon: "✈️" },
  { id: 6, key: "activities", icon: "⚽" },
  { id: 7, key: "objects", icon: "💡" },
  { id: 8, key: "symbols", icon: "❤️" },
  { id: 9, key: "flags", icon: "🏁" },
] as const;

// "corazon" encuentra "corazón".
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const load = async (locale: string) => {
  const data = locale === "en" ? await import("emojibase-data/en/compact.json") : await import("emojibase-data/es/compact.json");
  return (data.default as CompactEmoji[])
    .filter((e) => e.group !== undefined && e.group !== 2)
    .map((e) => ({ emoji: e.unicode, label: e.label, group: e.group, search: plain([e.label, ...(e.tags ?? [])].join(" ")) }));
};

// Todos los emojis, con buscador y categorias.
export default function EmojiPicker({ onPick }: { onPick: (emoji: string) => void }) {
  const t = useTranslations("dashboard.chat.reactions");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const { data, isError } = useQuery({ queryKey: ["emojis", locale], queryFn: () => load(locale), staleTime: Infinity });

  const sections = useMemo(() => {
    const q = plain(query.trim());
    const found = (data ?? []).filter((e) => !q || e.search.includes(q));
    return GROUPS.map((g) => ({ ...g, emojis: found.filter((e) => e.group === g.id) })).filter((g) => g.emojis.length > 0);
  }, [data, query]);

  return (
    <>
      <input
        type="search"
        autoFocus
        className="tf-react-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("search")}
        aria-label={t("search")}
      />
      {!query && (
        <div className="tf-react-tabs">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-label={t(`groups.${g.key}`)}
              title={t(`groups.${g.key}`)}
              onClick={() => {
                const list = listRef.current;
                const section = list?.querySelector<HTMLElement>(`[data-group="${g.id}"]`);
                if (list && section) list.scrollTop = section.offsetTop;
              }}
            >
              {g.icon}
            </button>
          ))}
        </div>
      )}
      <div ref={listRef} className="tf-react-list" aria-busy={!data && !isError}>
        {isError && <p className="caption">{t("loadError")}</p>}
        {data && sections.length === 0 && <p className="caption">{t("noResults")}</p>}
        {sections.map((g) => (
          <section key={g.id} data-group={g.id}>
            <h3 className="caption">{t(`groups.${g.key}`)}</h3>
            <div className="tf-react-grid">
              {g.emojis.map((e) => (
                <button key={e.emoji} type="button" aria-label={e.label} title={e.label} onClick={() => onPick(e.emoji)}>
                  {e.emoji}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
