"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button, PanelSection, TextareaField } from "@/components/ui/tourfy";
import { useContactNotes } from "@/hooks/useCustomers";

// Notas del equipo sobre el cliente: las ve toda la agencia, el cliente no.
export default function CustomerNotes({ contactId }: { contactId: string }) {
  const t = useTranslations("dashboard.customers.notes");
  const locale = useLocale();
  const { notes, add, remove } = useContactNotes(contactId);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const save = async () => {
    if (!draft.trim() || saving) return;
    setSaving(true);
    try {
      await add(draft);
      setDraft("");
    } catch {
      toast.error(t("saveError"));
    } finally {
      setSaving(false);
    }
  };

  const del = async (id: string) => {
    setDeleting(id);
    try {
      await remove(id);
    } catch {
      toast.error(t("deleteError"));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <PanelSection title={t("title")}>
      <TextareaField
        label={t("label")}
        hideLabel
        rows={2}
        maxLength={1000}
        placeholder={t("placeholder")}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        style={{ width: "100%", resize: "none", minHeight: 0 }}
      />
      {draft.trim() && (
        <Button size="sm" variant="primary" onClick={() => void save()} loading={saving} disabled={saving} style={{ alignSelf: "flex-end" }}>
          {t("save")}
        </Button>
      )}
      {notes.map((n) => (
        <div key={n.id} style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1, minWidth: 0 }}>
            <span className="body" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{n.body}</span>
            <span className="caption" style={{ color: "var(--text-3)" }}>
              {n.author?.full_name?.trim() || n.author?.email.split("@")[0] || t("team")}
              {" · "}
              {new Date(n.created_at).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={Trash2}
            aria-label={t("delete")}
            title={t("delete")}
            loading={deleting === n.id}
            disabled={deleting !== null}
            onClick={() => void del(n.id)}
          />
        </div>
      ))}
    </PanelSection>
  );
}
