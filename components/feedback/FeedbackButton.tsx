"use client";

import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ImageIcon, MessageCircle } from "lucide-react";
import { Button, Icon, Modal, Segmented, TextareaField } from "@/components/ui/tourfy";

type Kind = "bug" | "idea" | "other";
const KINDS: Kind[] = ["idea", "bug", "other"];
// Captura opcional: mismo limite que el server (Vercel corta en 4.5 MB).
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

// "Enviar comentarios" (menu del usuario en el sidebar): las agencias nos
// cuentan errores o lo que les falta. Llega por correo al equipo de Tourfy
// (y queda guardado).
export default function FeedbackDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("dashboard.feedback");
  const pathname = usePathname();
  const [kind, setKind] = useState<Kind>("idea");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  // Captura + object URL de su miniatura (se libera al cambiarla o quitarla).
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null);
  const image = shot?.file ?? null;
  const fileRef = useRef<HTMLInputElement>(null);

  function setImage(file: File | null) {
    setShot((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return file ? { file, url: URL.createObjectURL(file) } : null;
    });
  }

  function pickImage(file: File | null | undefined) {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return toast.error(t("imageType"));
    if (file.size > MAX_IMAGE_BYTES) return toast.error(t("imageTooLarge"));
    setImage(file);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 3) return;
    setSending(true);
    const form = new FormData();
    form.set("kind", kind);
    form.set("message", message.trim());
    if (pathname) form.set("page", pathname);
    if (image) form.set("image", image);
    const res = await fetch("/api/feedback", { method: "POST", body: form }).catch(() => null);
    setSending(false);
    if (res?.ok) {
      toast.success(t("thanks"));
      setMessage("");
      setImage(null);
      onClose();
    } else {
      const body = await res?.json().catch(() => ({}));
      toast.error(body?.error || t("error"));
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("title")}
      description={t("sub")}
      closeLabel={t("close")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button variant="primary" type="submit" form="feedback-form" loading={sending} disabled={message.trim().length < 3}>
            {sending ? t("sending") : t("send")}
          </Button>
        </>
      }
    >
      <form id="feedback-form" onSubmit={send} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Segmented
          label={t("kindLabel")}
          value={kind}
          onChange={setKind}
          options={KINDS.map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
        />
        <TextareaField
          label={t("messageLabel")}
          hideLabel
          rows={5}
          maxLength={4000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onPaste={(e) => {
            const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
            if (file) {
              e.preventDefault();
              pickImage(file);
            }
          }}
          placeholder={t(`placeholders.${kind}`)}
        />
        <input
          ref={fileRef}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          hidden
          onChange={(e) => {
            pickImage(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {shot ? (
          <div className="tf-card" style={{ display: "flex", alignItems: "center", gap: 12, padding: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- object URL local */}
            <img src={shot.url} alt="" style={{ width: 80, height: 56, borderRadius: "var(--radius-md)", objectFit: "cover" }} />
            <span className="caption" style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-2)" }}>
              {shot.file.name}
            </span>
            <Button variant="ghost" size="sm" onClick={() => setImage(null)}>
              {t("removeImage")}
            </Button>
          </div>
        ) : (
          <div className="tf-row">
            <Button variant="ghost" size="sm" icon={ImageIcon} onClick={() => fileRef.current?.click()}>
              {t("attach")}
            </Button>
            <span className="caption" style={{ color: "var(--text-3)" }}>{t("attachHint")}</span>
          </div>
        )}
      </form>
    </Modal>
  );
}

// Item del menu del usuario que abre el formulario.
export function FeedbackMenuItem({ onClick }: { onClick: () => void }) {
  const t = useTranslations("dashboard.feedback");
  return (
    <button type="button" role="menuitem" className="tf-menu-item" style={{ width: "100%", boxSizing: "border-box" }} onClick={onClick}>
      <Icon icon={MessageCircle} />
      {t("button")}
    </button>
  );
}
