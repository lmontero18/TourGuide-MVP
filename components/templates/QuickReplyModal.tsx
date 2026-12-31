"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button, Field, Modal, TextareaField } from "@/components/ui/tourfy";
import type { QuickReplyInput } from "@/hooks/useQuickReplies";
import { QUICK_REPLY_BODY_MAX, QUICK_REPLY_NAME_MAX } from "@/lib/quickReplies";

interface QuickReplyModalProps {
  // Sin id = nueva. Montar con `key` para empezar de cero en cada una.
  initial: QuickReplyInput;
  onSave: (input: QuickReplyInput) => Promise<void>;
  onRemove?: (id: string) => Promise<void>;
  onClose: () => void;
}

// Crear o editar una respuesta rapida, desde el chat o desde Plantillas.
export default function QuickReplyModal({ initial, onSave, onRemove, onClose }: QuickReplyModalProps) {
  const t = useTranslations("dashboard.quickReplies");
  const [name, setName] = useState(initial.name);
  const [body, setBody] = useState(initial.body);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const { id } = initial;

  const run = async (action: () => Promise<void>, done: string, failed: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      onClose();
    } catch {
      toast.error(failed);
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={t(id ? "editTitle" : "newTitle")}
      closeLabel={t("close")}
      footer={
        <>
          {id && onRemove && (
            <Button
              variant={confirming ? "danger" : "ghost"}
              style={{ marginRight: "auto" }}
              disabled={busy}
              onClick={() => (confirming ? void run(() => onRemove(id), t("removed"), t("removeError")) : setConfirming(true))}
            >
              {t(confirming ? "removeConfirm" : "remove")}
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>{t("cancel")}</Button>
          <Button
            variant="primary"
            disabled={busy || !name.trim() || !body.trim()}
            onClick={() => void run(() => onSave({ id, name, body }), t("saved"), t("saveError"))}
          >
            {t("save")}
          </Button>
        </>
      }
    >
      <Field
        label={t("name")}
        help={t("nameHelp")}
        placeholder={t("namePlaceholder")}
        value={name}
        maxLength={QUICK_REPLY_NAME_MAX}
        onChange={(e) => setName(e.target.value)}
      />
      <TextareaField
        label={t("body")}
        help={t("bodyHelp")}
        placeholder={t("bodyPlaceholder")}
        rows={8}
        value={body}
        maxLength={QUICK_REPLY_BODY_MAX}
        onChange={(e) => setBody(e.target.value)}
      />
    </Modal>
  );
}
