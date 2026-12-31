"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FileSpreadsheet, FileText, LoaderCircle, Plus, Send, TriangleAlert, X } from "lucide-react";
import { Button, Icon } from "@/components/ui/tourfy";
import { MAX_FILES, type Attachment } from "@/hooks/useAttachments";

const KIND: Record<string, string> = { doc: "Word", docx: "Word", xls: "Excel", xlsx: "Excel" };
const MAX_CAPTION_HEIGHT = 120;
// Tope de WhatsApp para el texto de un archivo.
const MAX_CAPTION = 1024;

interface FilePreviewProps {
  files: Attachment[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
  onClose: () => void;
  onSend: () => void;
  caption: string;
  onCaptionChange: (value: string) => void;
  onPaste: (e: React.ClipboardEvent) => void;
  disabled?: boolean;
  // Por que no se puede enviar todavia (dato por llenar de una respuesta rapida).
  notice?: string;
}

const extension = (name: string) => /\.([a-z0-9]{2,5})$/i.exec(name)?.[1].toLowerCase() ?? "";

function formatSize(bytes: number, locale: string) {
  const mb = bytes / (1024 * 1024);
  return mb >= 1
    ? `${mb.toLocaleString(locale, { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const docIcon = (name: string) => (KIND[extension(name)] === "Excel" ? FileSpreadsheet : FileText);

// Lo que se va a mandar, en grande, antes de mandarlo (como WhatsApp Web). De
// Word y Excel el navegador no puede mostrar el contenido: va el nombre.
export default function FilePreview({ files, selectedId, onSelect, onRemove, onAdd, onClose, onSend, caption, onCaptionChange, onPaste, disabled, notice }: FilePreviewProps) {
  const t = useTranslations("dashboard.chat");
  const locale = useLocale();
  const captionRef = useRef<HTMLTextAreaElement>(null);
  const index = Math.max(0, files.findIndex((a) => a.id === selectedId));
  const current = files[index];
  const ext = extension(current.file.name);
  const size = formatSize(current.file.size, locale);

  useEffect(() => captionRef.current?.focus(), []);

  useLayoutEffect(() => {
    const el = captionRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_CAPTION_HEIGHT)}px`;
  }, [caption]);

  const detail = [
    files.length > 1 && t("filePreview.position", { n: index + 1, total: files.length }),
    KIND[ext],
    current.pages && t("filePreview.pages", { count: current.pages }),
    size,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="tf-file-preview"
      role="dialog"
      aria-label={t("filePreview.title")}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="tf-file-preview-top">
        <Button variant="ghost" iconOnly icon={X} onClick={onClose} aria-label={t("filePreview.close")} title={t("filePreview.close")} />
        <div className="tf-file-preview-title">
          <span className="tf-file-preview-name" title={current.file.name}>{current.file.name}</span>
          <span className="tf-file-preview-detail">{detail}</span>
        </div>
      </div>

      <div className="tf-file-preview-body">
        {current.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- object URL local
          <img src={current.url} alt={current.file.name} />
        ) : current.loading ? (
          <span role="status" aria-label={t("filePreview.loading")} style={{ color: "var(--text-3)" }}>
            <LoaderCircle size={28} strokeWidth={1.5} className="tf-spin" aria-hidden />
          </span>
        ) : (
          <div className="tf-file-preview-card">
            <span className="tf-file-preview-card-icon" aria-hidden>
              <Icon icon={docIcon(current.file.name)} />
            </span>
            <span className="tf-file-preview-name">{current.file.name}</span>
            <span className="tf-file-preview-detail">{[KIND[ext] ?? ext.toUpperCase(), size].filter(Boolean).join(" · ")}</span>
          </div>
        )}
      </div>

      <div className="tf-file-preview-bottom">
        {notice && (
          <p className="caption tf-quick-gap" role="status">
            <Icon icon={TriangleAlert} small />
            {notice}
          </p>
        )}
        <div className="tf-input tf-composer">
          <textarea
            ref={captionRef}
            value={caption}
            onChange={(e) => onCaptionChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                onSend();
              }
            }}
            onPaste={onPaste}
            placeholder={t("filePreview.comment")}
            aria-label={t("filePreview.comment")}
            maxLength={MAX_CAPTION}
            rows={1}
            className="tf-composer-text"
          />
        </div>
        <div className="tf-file-preview-row">
          <div className="tf-file-preview-thumbs">
            {files.map((a) => (
              <div key={a.id} className="tf-file-preview-thumb">
                <button type="button" className="tf-file-preview-pick" aria-pressed={a.id === current.id} aria-label={a.file.name} title={a.file.name} onClick={() => onSelect(a.id)}>
                  {a.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- object URL local
                    <img src={a.url} alt="" />
                  ) : (
                    <>
                      <Icon icon={docIcon(a.file.name)} />
                      {extension(a.file.name)}
                    </>
                  )}
                </button>
                {files.length > 1 && (
                  <button type="button" className="tf-file-preview-remove" onClick={() => onRemove(a.id)} aria-label={t("filePreview.remove", { name: a.file.name })} title={t("removeAttachment")}>
                    <X size={12} strokeWidth={2.5} aria-hidden />
                  </button>
                )}
              </div>
            ))}
            {files.length < MAX_FILES && (
              <div className="tf-file-preview-thumb">
                <button type="button" className="tf-file-preview-pick tf-file-preview-pick--add" onClick={onAdd} disabled={disabled} aria-label={t("filePreview.attach")} title={t("filePreview.attach")}>
                  <Plus size={20} strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            )}
          </div>
          <Button variant="primary" iconOnly icon={Send} onClick={onSend} disabled={disabled || !!notice} aria-label={t("send")} title={t("send")} className="tf-file-preview-send" />
        </div>
      </div>
    </div>
  );
}
