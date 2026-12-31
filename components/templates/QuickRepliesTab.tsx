"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Pencil, Plus, Zap } from "lucide-react";
import { Alert, Button, Card, EmptyState, Icon, PageHeader, SearchInput } from "@/components/ui/tourfy";
import QuickReplyModal from "@/components/templates/QuickReplyModal";
import { TextLines } from "@/components/skeletons/primitives";
import { useQuickReplies, type QuickReplyInput } from "@/hooks/useQuickReplies";
import { searchQuickReplies } from "@/lib/quickReplies";

// Pestaña "Respuestas rapidas" de Plantillas: todo el equipo las crea y edita.
export default function QuickRepliesTab({ tabs }: { tabs: ReactNode }) {
  const t = useTranslations("dashboard.quickReplies");
  const { replies, loading, error, save, remove } = useQuickReplies();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<QuickReplyInput | null>(null);
  const found = searchQuickReplies(replies, query);
  const create = () => setEditing({ name: "", body: "" });
  const newButton = <Button variant="primary" icon={Plus} onClick={create}>{t("new")}</Button>;

  return (
    <div className="tf-page">
      <PageHeader title={t("pageTitle")} description={t("intro")} actions={replies.length > 0 && newButton} />
      {tabs}
      {error && <Alert tone="error" title={t("loadError")} />}
      {loading && !error && (
        <Card>
          <TextLines widths={["w-1/3", "w-2/3", "w-1/4", "w-3/4", "w-1/3", "w-1/2"]} lineClassName="h-7" />
        </Card>
      )}
      {!loading && !error && replies.length === 0 && (
        <EmptyState icon={Zap} title={t("emptyTitle")} action={newButton}>{t("emptyText")}</EmptyState>
      )}
      {replies.length > 0 && (
        <>
          <SearchInput label={t("search")} placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} style={{ maxWidth: 360 }} />
          <Card style={{ padding: 4 }}>
            {found.map((r) => (
              <button key={r.id} type="button" className="tf-quick-item tf-quick-item--row" onClick={() => setEditing(r)}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="item-title tf-quick-name">{r.name}</span>
                  <span className="body tf-quick-line">{r.body}</span>
                </span>
                <span className="label tf-quick-edit"><Icon icon={Pencil} small />{t("edit")}</span>
              </button>
            ))}
            {found.length === 0 && <p className="body" style={{ margin: 0, padding: 12, color: "var(--text-2)" }}>{t("noResults")}</p>}
          </Card>
        </>
      )}
      {editing && (
        <QuickReplyModal key={editing.id ?? "new"} initial={editing} onSave={save} onRemove={remove} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
