"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Button, Field } from "@/components/ui/tourfy";
import { useAttendantList } from "@/hooks/useAttendant";

// Nombres que salen en las cuentas compartidas (flag attendantLock). El equipo
// tambien se agrega desde el chat; sacar uno es solo del admin.
export default function SharedNames() {
  const t = useTranslations("dashboard.agents.sharedNames");
  const tA = useTranslations("dashboard.attendant");
  const { attendants, loading, add, archive } = useAttendantList(true);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      await add(name);
      setName("");
    } catch {
      toast.error(tA("addError"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string, who: string) => {
    if (!confirm(tA("removeConfirm", { name: who }))) return;
    try {
      await archive(id);
    } catch {
      toast.error(tA("removeError"));
    }
  };

  if (loading) return null;
  return (
    <div className="tf-card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12, borderRadius: "var(--radius-xl)" }}>
      <div>
        <h2 className="item-title" style={{ margin: 0 }}>{t("title")}</h2>
        <p className="body" style={{ margin: "4px 0 0", color: "var(--text-2)" }}>{t("help")}</p>
      </div>
      {attendants.length > 0 && (
        <ul style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: 0, padding: 0, listStyle: "none" }}>
          {attendants.map((a) => (
            <li key={a.id} className="body" style={{ display: "inline-flex", alignItems: "center", gap: 2, paddingLeft: 12, border: "1px solid var(--border)", borderRadius: "var(--radius-md)" }}>
              {a.name}
              <Button variant="ghost" size="sm" iconOnly icon={X} aria-label={tA("remove", { name: a.name })} title={tA("remove", { name: a.name })} onClick={() => void remove(a.id, a.name)} />
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} style={{ display: "flex", alignItems: "flex-end", gap: 8, maxWidth: 360 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Field label={t("nameLabel")} placeholder={tA("namePlaceholder")} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        </div>
        <Button type="submit" disabled={!name.trim() || saving}>{t("add")}</Button>
      </form>
    </div>
  );
}
