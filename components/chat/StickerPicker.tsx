"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus, Sticker as StickerIcon, X } from "lucide-react";
import { Button, Icon } from "@/components/ui/tourfy";
import { useDismiss } from "@/hooks/useDismiss";
import type { StickerWithUrl } from "@/hooks/useStickers";
import { STICKER_UPLOAD_MAX_BYTES, STICKER_UPLOAD_TYPES } from "@/lib/stickers";

interface StickerPickerProps {
  stickers: StickerWithUrl[];
  loading: boolean;
  error: boolean;
  disabled?: boolean;
  onSend: (sticker: StickerWithUrl) => void;
  onUpload: (file: File) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

// Boton Stickers del campo para escribir: abre los de la agencia y un toque lo
// manda. "+" sube una imagen; "Quitar" muestra una X en cada uno.
export default function StickerPicker({ stickers, loading, error, disabled, onSend, onUpload, onRemove }: StickerPickerProps) {
  const t = useTranslations("dashboard.chat.stickers");
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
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
    void run(() => onUpload(file));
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
            {stickers.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setRemoving((v) => !v)}>
                {removing ? t("done") : t("remove")}
              </Button>
            )}
          </div>
          {(error || (!loading && stickers.length === 0)) && (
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
            {stickers.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className="tf-sticker-tile"
                disabled={busy}
                aria-label={t(removing ? "removeOne" : "sendOne", { n: i + 1 })}
                onClick={() => {
                  if (removing) return void run(() => onRemove(s.id));
                  close();
                  onSend(s);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- signed URL efímera, y next/image quita la animación */}
                <img src={s.url} alt="" loading="lazy" />
                {removing && (
                  <span className="tf-sticker-x">
                    <Icon icon={X} small />
                  </span>
                )}
              </button>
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
