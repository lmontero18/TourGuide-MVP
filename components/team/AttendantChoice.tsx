"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button, Field, Modal } from "@/components/ui/tourfy";
import { useAttendantList } from "@/hooks/useAttendant";
import { answerSaleAttendant, useSaleAttendantRequest } from "@/hooks/useSaleAttendant";
import type { Attendant } from "@/types";

interface AttendantChoiceProps {
  attendants: Attendant[];
  loading?: boolean;
  onChoose: (attendant: Attendant) => void;
  onAdd: (name: string) => Promise<Attendant>;
}

// Los nombres del equipo, a un toque. "Agregar nombre" suma a quien falta y lo
// deja elegido.
export function AttendantChoice({ attendants, loading, onChoose, onAdd }: AttendantChoiceProps) {
  const t = useTranslations("dashboard.attendant");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      onChoose(await onAdd(name));
    } catch {
      toast.error(t("addError"));
      setSaving(false);
    }
  };

  if (loading) return <div style={{ minHeight: 40 }} aria-busy="true" />;

  if (adding || attendants.length === 0) {
    return (
      <form onSubmit={submit} style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 8 }}>
        <div style={{ flex: "1 1 180px", minWidth: 0 }}>
          <Field
            label={t("nameLabel")}
            placeholder={t("namePlaceholder")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoFocus={adding}
          />
        </div>
        <Button type="submit" variant="primary" disabled={!name.trim() || saving}>
          {t("save")}
        </Button>
        {attendants.length > 0 && (
          <Button variant="ghost" onClick={() => setAdding(false)}>
            {t("back")}
          </Button>
        )}
      </form>
    );
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {attendants.map((a) => (
        <Button key={a.id} variant="secondary" onClick={() => onChoose(a)}>
          {a.name}
        </Button>
      ))}
      <Button variant="ghost" icon={Plus} onClick={() => setAdding(true)}>
        {t("addName")}
      </Button>
    </div>
  );
}

// Cuenta compartida (flag attendantLock): va en lugar del campo para escribir
// hasta que alguien toca su nombre.
export function AttendantLock(props: AttendantChoiceProps) {
  const t = useTranslations("dashboard.attendant");
  return (
    <section aria-label={t("lockTitle")} style={{ display: "flex", flexDirection: "column", gap: 12, padding: "16px 20px 20px", borderTop: "1px solid var(--border)" }}>
      <p className="item-title" style={{ margin: 0 }}>{t("lockTitle")}</p>
      <AttendantChoice {...props} />
    </section>
  );
}

// "¿Quien hizo esta venta?": sale cuando la API pide el nombre al marcar
// Reservado (hooks/useSaleAttendant.ts). Cerrarla no marca la venta.
export function SaleAttendantModal() {
  const t = useTranslations("dashboard.attendant");
  const open = useSaleAttendantRequest();
  const { attendants, loading, add } = useAttendantList(open);
  return (
    <Modal open={open} onClose={() => answerSaleAttendant(null)} title={t("saleTitle")} description={t("saleDescription")} closeLabel={t("close")}>
      <AttendantChoice attendants={attendants} loading={loading} onChoose={answerSaleAttendant} onAdd={add} />
    </Modal>
  );
}
