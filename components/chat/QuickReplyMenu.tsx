"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/tourfy";
import type { QuickReply } from "@/lib/quickReplies";

interface QuickReplyMenuProps {
  id: string;
  found: QuickReply[];
  // Cuantas tiene la agencia: distingue "no hay" de "no coincide".
  total: number;
  active: number;
  loading: boolean;
  error: boolean;
  onPick: (reply: QuickReply) => void;
  onCreate: () => void;
}

// Lista que abre "/" arriba del campo para escribir. El foco se queda en el
// campo: las flechas y Enter las maneja ChatInput.
export default function QuickReplyMenu({ id, found, total, active, loading, error, onPick, onCreate }: QuickReplyMenuProps) {
  const t = useTranslations("dashboard.quickReplies");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, found]);

  const note = error ? t("loadError") : loading ? t("loading") : total === 0 ? t("emptyTitle") : found.length === 0 ? t("noResults") : null;

  return (
    // preventDefault: tocar la lista no le saca el foco al campo.
    <div className="tf-menu tf-quick" onMouseDown={(e) => e.preventDefault()}>
      <div className="tf-quick-head">
        <span className="item-title">{t("title")}</span>
        {!note && <span className="caption tf-quick-hint">{t("enterHint")}</span>}
      </div>
      {note && <p className="body" role="status" style={{ margin: 0, padding: "4px 12px 12px", color: "var(--text-2)" }}>{note}</p>}
      <div ref={listRef} id={id} role="listbox" aria-label={t("title")} className="tf-quick-list">
        {found.map((r, i) => (
          <button
            key={r.id}
            id={`${id}-${i}`}
            type="button"
            role="option"
            aria-selected={i === active}
            tabIndex={-1}
            className="tf-quick-item"
            onClick={() => onPick(r)}
          >
            <span className="item-title tf-quick-name">{r.name}</span>
            <span className="body tf-quick-preview">{r.body}</span>
          </button>
        ))}
      </div>
      <div className="tf-quick-foot">
        <Button variant="ghost" size="sm" icon={Plus} onClick={onCreate}>{t("new")}</Button>
        <ButtonLink href="/templates" variant="ghost" size="sm">{t("manage")}</ButtonLink>
      </div>
    </div>
  );
}
