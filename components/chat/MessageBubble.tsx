"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { DeliveryStatus, MessageRole } from "@/types";
import { useAuth } from "@/hooks/useAuth";
import { deliveryReason } from "@/lib/whatsapp/deliveryReasons";
import { useChatMediaUrl } from "@/hooks/useChatMediaUrl";
import { noticeText, parseReaction, parseSharedContacts, parseSticker } from "@/lib/whatsapp/placeholders";
import AudioPlayer from "@/components/chat/AudioPlayer";
import DocumentCard from "@/components/chat/DocumentCard";
import OrderCard from "@/components/chat/OrderCard";
import type { OrderData } from "@/lib/whatsapp/order";
import SharedContactCard from "@/components/chat/SharedContactCard";
import MessageReactions, { type MessageReactionsProps } from "@/components/chat/MessageReactions";
import { parseDocumentContent } from "@/lib/whatsapp/outboundMedia";
import { Bot, Check, CircleAlert, Clock } from "lucide-react";
import { Button, ButtonLink, Icon } from "@/components/ui/tourfy";
import { cn } from "@/lib/utils";

interface MessageBubbleProps {
  content: string;
  // Cuantos mensajes interactivos seguidos resume esta burbuja (groupNotices).
  count?: number;
  role: MessageRole;
  createdAt: string;
  mediaPath?: string | null;
  mediaType?: string | null;
  // Miniatura local de una foto que se esta enviando (optimista).
  previewUrl?: string | null;
  pending?: boolean;
  failed?: boolean;
  delivery?: DeliveryStatus | null;
  errorCode?: number | null;
  senderId?: string | null;
  senderName?: string | null;
  // Quien estaba atendiendo con la cuenta (flag attendants): va en vez de
  // "Tú" o el nombre de la cuenta, que con la cuenta compartida es la misma.
  attendantName?: string | null;
  templateName?: string | null;
  // Flag stickers: el sticker va solo, sin burbuja ni la descripcion del bot.
  stickers?: boolean;
  // Si viene, el sticker se puede guardar para mandarlo despues.
  onSaveSticker?: () => void;
  stickerSave?: "saving" | "saved";
  // Flag catalogOrders: pedido hecho desde el catalogo de WhatsApp.
  order?: OrderData | null;
  onNameProduct?: (code: string, name: string) => Promise<boolean>;
  // Flag messageReactions: carita al lado del mensaje y reacciones pegadas abajo.
  reactions?: Omit<MessageReactionsProps, "out" | "children">;
}

function Spinner({ size = 16 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, flex: "none", borderRadius: "50%", border: "2px solid currentColor", borderTopColor: "transparent", animation: "tf-spin .7s linear infinite" }}
    />
  );
}

// ✓ enviado · ✓✓ entregado · ✓✓ leido (como WhatsApp) + la palabra.
function Ticks({ status, label }: { status: DeliveryStatus; label: string }) {
  if (status === "failed") return null;
  const double = status !== "sent";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: status === "read" ? "var(--info-text)" : undefined }}>
      <svg width={double ? 15 : 11} height="10" viewBox={double ? "0 0 20 12" : "0 0 14 12"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M1 6.5l3.5 3.5L12 2" />
        {double && <path d="M7 6.5l3.5 3.5L18 2" />}
      </svg>
      {label}
    </span>
  );
}

// Burbuja del chat (ChatBubble del design system): el cliente a la izquierda;
// el bot y el equipo a la derecha, con quien lo escribio arriba.
export default function MessageBubble({ content, count = 1, role, createdAt, mediaPath, mediaType, previewUrl, pending, failed, delivery, errorCode, senderId, senderName, attendantName, templateName, stickers, onSaveSticker, stickerSave, order, onNameProduct, reactions }: MessageBubbleProps) {
  const t = useTranslations("dashboard.chat");
  const tD = useTranslations("dashboard.chat.delivery");
  const { role: userRole, user } = useAuth();
  const undelivered = delivery === "failed";
  const reason = deliveryReason(errorCode);
  const out = role !== "user";
  // Burbuja de agente: quien la escribio ("Tú" o el nombre) y si fue plantilla.
  // Mensajes viejos sin sender_id y los optimistas propios no llevan etiqueta.
  const author =
    role === "assistant"
      ? t("roleBot")
      : role === "agent" && (senderId || attendantName)
        ? [attendantName || (senderId === user?.id ? t("roleYou") : senderName ?? ""), templateName ? t("templateTag", { name: templateName }) : ""]
            .filter(Boolean)
            .join(" · ")
        : null;
  const signedUrl = useChatMediaUrl(mediaPath);
  const mediaUrl = signedUrl ?? previewUrl ?? null;
  const [imgFailed, setImgFailed] = useState(false);
  const isMediaPlaceholder = /^\[[a-z_]+\]$/.test(content);
  const reaction = parseReaction(content);
  const notice = noticeText(content, (kind, n) => t(`notices.${kind}`, { count: n }), count);
  const sharedContacts = parseSharedContacts(content);
  // Documento: tarjeta con el nombre + su texto. Sin archivo guardado (tipo que
  // no guardamos o ya vencido) la tarjeta no abre y dice donde verlo.
  const doc = mediaType === "document" || (!mediaType && !mediaPath) ? parseDocumentContent(content) : null;
  const docMissing = !!doc && !mediaPath && !pending;
  // Audio de WhatsApp: reproductor, y debajo la transcripcion si la hay (la
  // del cliente es lo que lee el bot). "[audio]" y "[Audio largo]" no se repiten.
  const [audioFailed, setAudioFailed] = useState(false);
  const audio = mediaType === "audio" && mediaUrl && !audioFailed;
  const audioPlaceholder = /^\[audio( largo)?\]$/i.test(content);
  // Mientras se firma la URL se reserva el lugar: si no, el chat salta.
  const parsedSticker = parseSticker(content);
  const sticker = stickers && (mediaPath || previewUrl) && !imgFailed ? parsedSticker : null;
  const textStyle = { margin: 0, whiteSpace: "pre-wrap" as const, overflowWrap: "anywhere" as const };

  const bubble = sticker ? (
    <div className={cn("tf-sticker", (undelivered || failed) && "is-error")} style={{ opacity: pending ? 0.7 : undefined }}>
      {mediaUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- signed URL efímera, y next/image quita la animación
        <img src={mediaUrl} alt={sticker.description ?? t("notices.sticker")} title={sticker.description ?? undefined} onError={() => setImgFailed(true)} />
      )}
    </div>
  ) : (
    <div
      className={cn(
        "tf-bubble",
        role === "assistant" && "tf-bubble--bot",
        role === "agent" && "tf-bubble--agent",
        (undelivered || failed) && "is-error",
      )}
      style={{ minWidth: 0, opacity: pending ? 0.7 : undefined, whiteSpace: "normal" }}
    >
      {doc ? (
        <DocumentCard
          filename={doc.filename}
          url={mediaUrl}
          isPdf={/\.pdf$/i.test(mediaPath ?? doc.filename)}
          missing={docMissing}
          pending={pending ? <Spinner /> : undefined}
        />
      ) : audio ? (
        <AudioPlayer src={mediaUrl} onError={() => setAudioFailed(true)} />
      ) : (
        mediaUrl && mediaType !== "audio" && (
          <a href={mediaUrl} target="_blank" rel="noopener noreferrer" style={{ position: "relative", display: "block", marginBottom: 6 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- signed URL efímera, no optimizable por next/image */}
            <img
              src={mediaUrl}
              alt={t("imageAlt")}
              style={{ maxHeight: parsedSticker ? 128 : 256, borderRadius: "var(--radius-md)", objectFit: "cover", display: "block" }}
              loading="lazy"
              onLoad={() => setImgFailed(false)}
              onError={() => setImgFailed(true)}
            />
            {pending && (
              <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "var(--radius-md)", background: "var(--overlay)", color: "#fff" }}>
                <Spinner size={24} />
              </span>
            )}
          </a>
        )
      )}
      {reaction ? (
        <p style={{ ...textStyle, display: "flex", alignItems: "center", gap: 6, color: "var(--text-2)" }}>
          {reaction.emoji && <span style={{ fontSize: 20, lineHeight: 1 }}>{reaction.emoji}</span>}
          <span style={{ fontStyle: "italic" }}>{t(reaction.removed ? "reactionRemoved" : "reacted")}</span>
        </p>
      ) : doc ? (
        doc.caption && <p style={{ ...textStyle, marginTop: 6 }}>{doc.caption}</p>
      ) : audio ? (
        !audioPlaceholder && (
          <p className="tf-audio-transcript">
            {role === "user" && <span className="tf-audio-transcript-label">{t("transcript")}</span>}
            {content}
          </p>
        )
      ) : order && onNameProduct ? (
        <OrderCard order={order} onName={onNameProduct} />
      ) : sharedContacts ? (
        <SharedContactCard contacts={sharedContacts} />
      ) : (
        !(mediaUrl && !imgFailed && isMediaPlaceholder && mediaType !== "audio") && (
          <p style={notice ? { ...textStyle, fontStyle: "italic", color: "var(--text-2)" } : textStyle}>{notice ?? content}</p>
        )
      )}
    </div>
  );

  return (
    <div className={cn("tf-msg", out ? "tf-msg--out" : "tf-msg--in")}>
      {author && (
        <div className={cn("tf-msg-who", role === "assistant" && "tf-msg-who--bot")}>
          {role === "assistant" && <Icon icon={Bot} small />}
          {author}
        </div>
      )}
      {reactions ? <MessageReactions {...reactions} out={out}>{bubble}</MessageReactions> : bubble}
      <div className={cn("tf-msg-meta", (undelivered || failed) && "tf-msg-meta--error")}>
        <span className="tf-num">{createdAt}</span>
        {role === "agent" && delivery && delivery !== "failed" && (
          <>
            ·<Ticks status={delivery} label={tD(delivery)} />
          </>
        )}
        {undelivered && (
          <>
            ·<Icon icon={CircleAlert} small />
            {tD("failed")}
          </>
        )}
        {pending && <Icon icon={Clock} small />}
        {sticker && onSaveSticker && (
          <>
            ·
            {stickerSave ? (
              <span role="status" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                {stickerSave === "saving" ? <Spinner size={10} /> : <Icon icon={Check} small />}
                {t(stickerSave === "saving" ? "stickers.saving" : "stickers.savedShort")}
              </span>
            ) : (
              <button type="button" className="tf-link-btn" onClick={onSaveSticker}>
                {t("stickers.save")}
              </button>
            )}
          </>
        )}
        {failed && <> · {t("failed")}</>}
      </div>
      {undelivered && (
        <div role="alert" className="tf-alert tf-alert--error" style={{ marginTop: 4, flexDirection: "column", gap: 4, maxWidth: "100%" }}>
          <span className="tf-alert-title">{tD(`titles.${reason}`)}</span>
          <span className="tf-alert-text">{tD(`reasons.${reason}`)}</span>
          <div className="tf-row" style={{ marginTop: 4 }}>
            {reason === "payment" &&
              (userRole === "admin" ? (
                <ButtonLink href="/settings/whatsapp#billing" variant="primary" size="sm">
                  {tD("addPayment")}
                </ButtonLink>
              ) : (
                <span className="caption" style={{ color: "var(--text-2)" }}>{tD("askAdmin")}</span>
              ))}
            <Button
              size="sm"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(content);
                  toast.success(tD("copied"));
                } catch {
                  toast.error(tD("copyFailed"));
                }
              }}
            >
              {tD("copy")}
            </Button>
            {errorCode != null && <span className="caption tf-num" style={{ marginLeft: "auto", color: "var(--text-3)" }}>{tD("code", { code: errorCode })}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
