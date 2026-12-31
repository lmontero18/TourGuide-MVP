"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus, Sticker as StickerIcon, X } from "lucide-react";
import { Button, Icon } from "@/components/ui/tourfy";
import { useDismiss } from "@/hooks/useDismiss";
import type { StickerWithUrl } from "@/hooks/useStickers";
import { cn } from "@/lib/utils";
import { STICKER_UPLOAD_MAX_BYTES, STICKER_UPLOAD_TYPES } from "@/lib/stickers";

interface StickerPickerProps {
  stickers: StickerWithUrl[];
  loading: boolean;
  // Se esta guardando uno desde un mensaje del chat.
  saving?: boolean;
  error: boolean;
  disabled?: boolean;
  onSend: (sticker: StickerWithUrl) => void;
  onUpload: (file: File) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

// Boton Stickers del campo para escribir: abre los de la agencia y un toque lo
// manda. "+" sube una imagen. Para quitar uno: la X que sale al pasar el
// mouse; en pantallas tactiles, "Quitar" muestra la X en todos.
export default function StickerPicker({ stickers, loading, saving, error, disabled, onSend, onUpload, onRemove }: StickerPickerProps) {
  const t = useTranslations("dashboard.chat.stickers");
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    setRemoving(false);
  }, []);
  useDismiss(ref, open, close);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("saveError"));
    } finally {
      setBusy(false);
    }
  };

  const handleFile = (file: File) => {
    if (!STICKER_UPLOAD_TYPES.includes(file.type)) return void toast.error(t("typeError"));
    if (file.size > STICKER_UPLOAD_MAX_BYTES) return void toast.error(t("sizeError"));
    setUploading(true);
    void run(() => onUpload(file)).finally(() => setUploading(false));
  };

  return (
    <div ref={ref} style={{ display: "flex" }}>
      <Button
        variant="ghost"
        iconOnly
        icon={StickerIcon}
        onClick={() => (open ? close() : setOpen(true))}
        disabled={disabled}
        aria-label={t("title")}
        title={t("title")}
        aria-expanded={open}
      />
      {open && !disabled && (
        <div className="tf-menu tf-stickers" role="dialog" aria-label={t("title")}>
          <div className="tf-stickers-head">
            <span className="label">{t("title")}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              {stickers.length > 0 && (
                <Button variant="ghost" size="sm" className="tf-stickers-edit" onClick={() => setRemoving((v) => !v)}>
                  {removing ? t("done") : t("remove")}
                </Button>
              )}
              <Button variant="ghost" size="sm" iconOnly icon={X} onClick={close} aria-label={t("close")} title={t("close")} />
            </span>
          </div>
          {(error || (!loading && !saving && !uploading && stickers.length === 0)) && (
            <p className="caption" style={{ margin: 0, color: "var(--text-2)" }}>{error ? t("loadError") : t("empty")}</p>
          )}
          <div className="tf-stickers-grid" aria-busy={loading || busy}>
            {!removing && (
              <button
                type="button"
                className="tf-sticker-tile tf-sticker-tile--add"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                aria-label={t("upload")}
                title={t("upload")}
              >
                <Icon icon={Plus} />
              </button>
            )}
            {(saving || uploading) && (
              <span className="tf-sticker-tile tf-sticker-tile--saving" role="status" aria-label={t("saving")}>
                <span aria-hidden="true" className="tf-sticker-spin" />
              </span>
            )}
            {stickers.map((s, i) => (
              <span key={s.id} className={cn("tf-sticker-cell", removing && "is-removing")}>
                <button
                  type="button"
                  className="tf-sticker-tile"
                  disabled={busy || removing}
                  aria-label={t("sendOne", { n: i + 1 })}
                  onClick={() => {
                    close();
                    onSend(s);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed URL efímera, y next/image quita la animación */}
                  <img src={s.url} alt="" loading="lazy" />
                </button>
                <button
                  type="button"
                  className="tf-sticker-x"
                  disabled={busy}
                  aria-label={t("removeOne", { n: i + 1 })}
                  title={t("remove")}
                  onClick={() => void run(() => onRemove(s.id))}
                >
                  <Icon icon={X} small />
                </button>
              </span>
            ))}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={STICKER_UPLOAD_TYPES.join(",")}
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) handleFile(file);
            }}
          />
        </div>
      )}
    </div>
  );
}
