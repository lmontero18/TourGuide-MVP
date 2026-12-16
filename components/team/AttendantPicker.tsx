"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus, UserCheck, X } from "lucide-react";
import { Button, Field, Icon, Modal } from "@/components/ui/tourfy";
import { useAttendant } from "@/hooks/useAttendant";

// "¿Quien esta atendiendo?" (flag attendants). Sale al abrir el panel en un
// aparato que todavia no tiene nombre, o al tocar "Cambiar". Sin nombre no se
// cierra: sin nombre no se puede mandar un mensaje.
export default function AttendantPicker() {
  const t = useTranslations("dashboard.attendant");
  const { pickerOpen, attendants, current, canArchive, choose, add, archive, closePicker } = useAttendant();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const close = () => {
    if (!current) return;
    setAdding(false);
    closePicker();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      const a = await add(name);
      setName("");
      setAdding(false);
      choose(a);
    } catch {
      toast.error(t("addError"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string, who: string) => {
    if (!confirm(t("removeConfirm", { name: who }))) return;
    try {
      await archive(id);
    } catch {
      toast.error(t("removeError"));
    }
  };

  return (
    <Modal open={pickerOpen} onClose={close} title={t("title")} description={t("description")} closeLabel={t("close")}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {attendants.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {attendants.map((a) => (
              <span key={a.id} style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
                <Button variant={current?.id === a.id ? "primary" : "secondary"} onClick={() => choose(a)}>
                  {a.name}
                </Button>
                {canArchive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    icon={X}
                    aria-label={t("remove", { name: a.name })}
                    title={t("remove", { name: a.name })}
                    onClick={() => void remove(a.id, a.name)}
                  />
                )}
              </span>
            ))}
          </div>
        )}

        {adding || attendants.length === 0 ? (
          <form onSubmit={submit} style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Field
                label={t("nameLabel")}
                placeholder={t("namePlaceholder")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                autoFocus
              />
            </div>
            <Button type="submit" variant="primary" disabled={!name.trim() || saving}>
              {t("save")}
            </Button>
          </form>
        ) : (
          <Button variant="ghost" icon={Plus} onClick={() => setAdding(true)} style={{ alignSelf: "flex-start" }}>
            {t("notListed")}
          </Button>
        )}
      </div>
    </Modal>
  );
}

// Arriba del campo para escribir: quien esta atendiendo en este aparato.
export function AttendantBar() {
  const t = useTranslations("dashboard.attendant");
  const { enabled, current, openPicker } = useAttendant();
  if (!enabled || !current) return null;
  return (
    <div className="caption" style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 20px 0", color: "var(--text-3)" }}>
      <Icon icon={UserCheck} small />
      <span>{t("answeringAs", { name: current.name })}</span>
      <Button variant="ghost" size="sm" onClick={openPicker}>
        {t("change")}
      </Button>
    </div>
  );
}
