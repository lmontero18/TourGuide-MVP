"use client";

import { Paperclip, Send, TriangleAlert, Zap } from "lucide-react";
import { Button, Icon } from "@/components/ui/tourfy";
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import QuickReplyMenu from "@/components/chat/QuickReplyMenu";
import QuickReplyModal from "@/components/templates/QuickReplyModal";
import { useDismiss } from "@/hooks/useDismiss";
import type { QuickReplyInput } from "@/hooks/useQuickReplies";
import { findGap, searchQuickReplies, slashQuery, type QuickReply } from "@/lib/quickReplies";
import FilePreview from "./FilePreview";
import { MAX_FILES, useAttachments } from "@/hooks/useAttachments";
import { outboundAccept } from "@/lib/whatsapp/outboundMedia";

// ~8 lineas de text-sm (20px) + padding.
const MAX_HEIGHT = 180;

interface ChatInputProps {
  onSend: (message: string) => void;
  // Si viene, se pueden adjuntar fotos y PDFs (CODE-194): clip, arrastrar o
  // pegar. Al enviar la bandeja se vacia y el chat muestra el envio.
  onSendFiles?: (files: File[], caption: string) => void;
  // Flag filePreview: los archivos se ven en grande antes de mandarlos y se
  // aceptan Word y Excel. Sin el flag, miniaturas arriba de la caja.
  filePreview?: boolean;
  disabled?: boolean;
  placeholder?: string;
  // Otro boton al lado del clip (stickers).
  extraAction?: React.ReactNode;
  // Respuestas rapidas (flag quickReplies): "/" o el rayo abren la lista.
  quickReplies?: {
    replies: QuickReply[];
    loading: boolean;
    error: boolean;
    save: (input: QuickReplyInput) => Promise<void>;
  };
}

export default function ChatInput({ onSend, onSendFiles, filePreview = false, disabled, placeholder, extraAction, quickReplies }: ChatInputProps) {
  const t = useTranslations("dashboard.chat");
  const [value, setValue] = useState("");
  const { files, add, remove: removeFile, clear } = useAttachments(filePreview);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const canAttach = !!onSendFiles && !disabled;
  const previewing = filePreview && files.length > 0;

  // La lista esta abierta mientras el texto termine en "/busqueda". Cerrarla
  // (Esc o clic afuera) deja el texto como esta: vale para ESE "/".
  const tq = useTranslations("dashboard.quickReplies");
  const menuId = useId();
  const composerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  // El mensaje trae una respuesta rapida: si le queda un XXXX, no se envia.
  const [fromReply, setFromReply] = useState(false);
  const selectNext = useRef<{ start: number; end: number } | null>(null);
  const slash = quickReplies && !disabled ? slashQuery(value) : null;
  const slashStart = slash?.start ?? null;
  const query = slash?.query ?? "";
  // En la vista previa de archivos no hay lista: ahi el texto es el comentario.
  const menuOpen = !previewing && slashStart !== null && slashStart !== dismissedAt;
  const replies = quickReplies?.replies;
  const found = useMemo(() => (menuOpen && replies ? searchQuickReplies(replies, query) : []), [menuOpen, replies, query]);
  const current = Math.min(active, Math.max(found.length - 1, 0));
  const hasGap = fromReply && !!findGap(value);
  const closeMenu = useCallback(() => setDismissedAt(slashStart), [slashStart]);
  useDismiss(composerRef, menuOpen && !creating, closeMenu);

  const changeValue = (next: string) => {
    setValue(next);
    setActive(0);
    if (!slashQuery(next)) setDismissedAt(null);
    if (!next.trim()) setFromReply(false);
  };

  // Agrega el texto donde estaba el "/" y selecciona el primer dato por llenar.
  const pickReply = (reply: QuickReply) => {
    const before = value.slice(0, slashStart ?? value.length);
    const next = before + reply.body;
    const gap = findGap(reply.body);
    selectNext.current = gap
      ? { start: before.length + gap.start, end: before.length + gap.end }
      : { start: next.length, end: next.length };
    changeValue(next);
    setFromReply(true);
  };

  const toggleMenu = () => {
    if (menuOpen) changeValue(value.slice(0, slashStart!));
    else if (slash) setDismissedAt(null);
    else changeValue(!value || /\s$/.test(value) ? `${value}/` : `${value} /`);
    ref.current?.focus();
  };

  // Crece con el texto hasta MAX_HEIGHT y despues scrollea adentro (CODE-192).
  // Al enviar, value vuelve a "" y la altura vuelve a la minima. Al cerrar la
  // vista previa la caja se monta de nuevo y hay que medirla otra vez.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
    if (selectNext.current) {
      el.focus();
      el.setSelectionRange(selectNext.current.start, selectNext.current.end);
      selectNext.current = null;
    }
  }, [value, previewing]);

  const addFiles = (list: FileList | File[]) => {
    const { added, rejected } = add(list);
    if (rejected === "type") toast.error(t(filePreview ? "errors.fileTypeOffice" : "errors.fileType"));
    if (rejected === "size") toast.error(t(filePreview ? "errors.fileTooLargeOffice" : "errors.fileTooLarge"));
    if (added.length) setSelectedId(added[0].id);
  };

  const pasteFiles = (e: React.ClipboardEvent) => {
    if (!canAttach || !e.clipboardData.files.length) return;
    e.preventDefault();
    addFiles(e.clipboardData.files);
  };

  // Al quitar el que se esta viendo queda el de al lado.
  const removeFromPreview = (id: string) => {
    const i = files.findIndex((a) => a.id === id);
    if (id === selectedId) setSelectedId((files[i + 1] ?? files[i - 1])?.id ?? null);
    removeFile(id);
  };

  // Cierra la vista previa: el texto escrito queda en la caja.
  const closePreview = () => {
    clear();
    requestAnimationFrame(() => ref.current?.focus());
  };

  const handleSend = () => {
    if (disabled || menuOpen || hasGap) return;
    setFromReply(false);
    if (files.length && onSendFiles) {
      // Las miniaturas de la bandeja se liberan: el chat usa sus propias.
      onSendFiles(files.map((a) => a.file), value.trim());
      clear();
      setValue("");
      if (filePreview) requestAnimationFrame(() => ref.current?.focus());
      return;
    }
    if (!value.trim()) return;
    onSend(value.trim());
    setValue("");
  };

  return (
    <div
      // Con la vista previa abierta, ella se ubica sobre todo el chat (ChatWindow).
      className={previewing ? undefined : "relative"}
      style={{ padding: "12px 20px 20px", boxShadow: dragging ? "inset 0 0 0 2px var(--focus)" : undefined }}
      onDragOver={(e) => {
        if (!canAttach || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={(e) => {
        if (!canAttach) return;
        e.preventDefault();
        setDragging(false);
        addFiles(e.dataTransfer.files);
      }}
    >
      {dragging && (
        <div className="label pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-surface-3/95 text-fg">
          {t(filePreview ? "filePreview.drop" : "dropFiles")}
        </div>
      )}

      {!filePreview && files.length > 0 && (
        <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
          {files.map((a) => (
            <div
              key={a.id}
              title={a.file.name}
              className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
            >
              {a.url ? (
                // eslint-disable-next-line @next/next/no-img-element -- object URL local
                <img src={a.url} alt={a.file.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-1.5 text-center">
                  <span className="rounded bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white">PDF</span>
                  <span className="line-clamp-2 break-all text-[10px] leading-tight text-slate-600">{a.file.name}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => removeFile(a.id)}
                aria-label={t("removeAttachment")}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-navy-900/70 text-white opacity-90 hover:bg-navy-900"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>
          ))}
          {files.length < MAX_FILES && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label={t("attach")}
              title={t("attach")}
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-slate-300 hover:text-navy-900"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </button>
          )}
        </div>
      )}

      {hasGap && !previewing && (
        <p className="caption tf-quick-gap" role="status">
          <Icon icon={TriangleAlert} small />
          {tq("fillGap")}
        </p>
      )}
      {creating && quickReplies && (
        <QuickReplyModal initial={{ name: "", body: "" }} onSave={quickReplies.save} onClose={() => setCreating(false)} />
      )}
      {onSendFiles && (
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={outboundAccept(filePreview)}
          hidden
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      )}

      {previewing ? (
        <FilePreview
          files={files}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onRemove={removeFromPreview}
          onAdd={() => fileRef.current?.click()}
          onClose={closePreview}
          onSend={handleSend}
          caption={value}
          onCaptionChange={changeValue}
          onPaste={pasteFiles}
          disabled={disabled}
          notice={hasGap ? tq("fillGap") : undefined}
        />
      ) : (
        <div ref={composerRef} className="tf-input tf-composer">
          {menuOpen && quickReplies && (
            <QuickReplyMenu
              id={menuId}
              found={found}
              total={quickReplies.replies.length}
              active={current}
              loading={quickReplies.loading}
              error={quickReplies.error}
              onPick={pickReply}
              onCreate={() => setCreating(true)}
            />
          )}
          {onSendFiles && (
            <Button
              variant="ghost"
              iconOnly
              icon={Paperclip}
              onClick={() => fileRef.current?.click()}
              disabled={disabled || files.length >= MAX_FILES}
              aria-label={t(filePreview ? "filePreview.attach" : "attach")}
              title={t(filePreview ? "filePreview.attach" : "attach")}
            />
          )}
          {extraAction}
          {quickReplies && (
            <Button
              variant="ghost"
              iconOnly
              icon={Zap}
              // Sin esto el campo pierde el foco (y el teclado del celular se cierra).
              onMouseDown={(e) => e.preventDefault()}
              onClick={toggleMenu}
              disabled={disabled}
              aria-label={tq("title")}
              aria-expanded={menuOpen}
              title={tq("title")}
            />
          )}
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => changeValue(e.target.value)}
            onKeyDown={(e) => {
              if (menuOpen && found.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                e.preventDefault();
                setActive((current + (e.key === "ArrowDown" ? 1 : found.length - 1)) % found.length);
              } else if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (menuOpen) {
                  if (found.length) pickReply(found[current]);
                } else handleSend();
              }
            }}
            onPaste={pasteFiles}
            placeholder={files.length ? t("captionPlaceholder") : placeholder || t("typePlaceholder")}
            disabled={disabled}
            rows={1}
            aria-label={t("messageLabel")}
            aria-controls={menuOpen ? menuId : undefined}
            aria-activedescendant={menuOpen && found.length ? `${menuId}-${current}` : undefined}
            className="tf-composer-text"
          />
          <Button
            variant="primary"
            iconOnly
            icon={Send}
            onClick={handleSend}
            disabled={disabled || menuOpen || hasGap || (!value.trim() && !files.length)}
            aria-label={t("send")}
            title={t("send")}
          />
        </div>
      )}
    </div>
  );
}
