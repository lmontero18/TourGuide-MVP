"use client";

import BookingPrompt from "@/components/chat/BookingPrompt";
import { useBookingPrompt } from "@/hooks/useBookingPrompt";
import type { ConversationLead } from "@/hooks/useLeads";
import Link from "next/link";
import { Fragment, useRef, useEffect, useState, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import MessageBubble from "./MessageBubble";
import ChatInput from "./ChatInput";
import TakeControlButton from "./TakeControlButton";
import AssignMenu from "./AssignMenu";
import TemplatePicker from "./TemplatePicker";
import StickerPicker from "./StickerPicker";
import ChannelIcon from "@/components/conversations/ChannelIcon";
import { ChatMessagesSkeleton } from "./ChatSkeleton";
import type { LucideIcon } from "lucide-react";
import { Bot, Calendar, Check, ChevronLeft, CircleAlert, Ellipsis, Hand, Handshake, MailOpen, RefreshCw, Send, Trash2, User, UserCheck } from "lucide-react";
import { Alert, Avatar, Button, Chip, Icon, SystemMessage, WindowNotice, buttonClassName } from "@/components/ui/tourfy";
import { useMessages } from "@/hooks/useMessages";
import { useConversationControl } from "@/hooks/useConversationControl";
import { useAuth } from "@/hooks/useAuth";
import { AttendantRequiredError, useSendChatFile } from "@/hooks/useSendChatFile";
import { useStickers, type StickerWithUrl } from "@/hooks/useStickers";
import { useQuickReplies } from "@/hooks/useQuickReplies";
import { useAttendant, useAttendantLock } from "@/hooks/useAttendant";
import { AttendantBar } from "@/components/team/AttendantPicker";
import { AttendantLock } from "@/components/team/AttendantChoice";
import { useConversationsContext } from "@/components/providers/ConversationsProvider";
import { inboxHref } from "@/lib/conversations/path";
import { hasFeature } from "@/lib/features";
import { STICKER_CONTENT, groupNotices, parseNotice, parseReaction } from "@/lib/whatsapp/placeholders";
import { isReactable } from "@/lib/reactions";
import { outboundMediaContent, outboundMediaSpec, type OutboundMediaKind } from "@/lib/whatsapp/outboundMedia";
import type { Assignee, ContactKind, ConversationStatus, MessageRole } from "@/types";

interface ChatWindowProps {
  conversationId: string;
  contactName: string | null;
  contactPhone: string;
  initialBotActive?: boolean;
  initialAssignee?: Assignee | null;
  initialStatus?: ConversationStatus;
  // Boton Ficha: lo arma la pagina, que tambien muestra el panel de la ficha.
  leadButton?: React.ReactNode;
  // Ficha del cliente, para "Marcar reservado" y el aviso "¿Ya reservó?"
  // (flag bookingPrompt). Sin ella (negocios) no salen.
  conversationLead?: ConversationLead;
  // Prueba de diseno (flag inboxPreview): linea bajo el nombre y aviso sobre el
  // cuadro de texto.
  subtitle?: string;
  insight?: React.ReactNode;
  channel?: string | null;
  // Correo que dejo el cliente: en el chat web, a donde le llega la respuesta.
  contactEmail?: string | null;
  // Cliente o negocio (flag businessContacts). Sin el flag no se pasa y no se
  // muestra nada.
  contactKind?: ContactKind;
}

interface OptimisticMessage {
  id: string;
  content: string;
  role: MessageRole;
  sentAt: number;
  status: "pending" | "failed";
  // Foto/PDF que se esta mandando (CODE-194): se muestra al instante con la
  // miniatura local; desaparece cuando llega el mensaje real con este path.
  media?: { kind: OutboundMediaKind | "sticker"; previewUrl: string | null; path: string | null };
}

const WINDOW_MS = 24 * 60 * 60 * 1000;
// Desde cuando avisar que la ventana esta por cerrarse.
const WINDOW_WARN_MS = 2 * 60 * 60 * 1000;

function splitLeft(ms: number) {
  const min = Math.max(1, Math.round(ms / 60_000));
  return { h: Math.floor(min / 60), m: min % 60 };
}

function formatTime(iso: string, locale: string) {
  return new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

// Dia local del mensaje (zona horaria de quien mira), para los separadores.
function dayKey(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

// "Hoy", "Ayer", "lunes 13 de octubre" (con año si no es el actual).
function dayLabel(ms: number, locale: string, today: string, yesterday: string) {
  const now = new Date();
  if (dayKey(ms) === dayKey(now.getTime())) return today;
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (dayKey(ms) === dayKey(y.getTime())) return yesterday;
  const d = new Date(ms);
  const label = d.toLocaleDateString(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const NO_UPDATE: ConversationLead["update"] = async () => ({ ok: false, error: "" });

export default function ChatWindow({
  conversationId,
  contactName,
  contactPhone,
  initialBotActive = true,
  initialAssignee = null,
  initialStatus = "open",
  leadButton,
  conversationLead,
  subtitle,
  insight,
  channel,
  contactEmail,
  contactKind,
}: ChatWindowProps) {
  // Chat de la pagina web: solo texto y sin la ventana de 24 h de WhatsApp.
  const web = channel === "web";
  const router = useRouter();
  // Clientes o Negocios: a que bandeja se vuelve.
  const listHref = inboxHref(usePathname());
  const { markUnread } = useConversationsContext();
  const t = useTranslations("dashboard.chat");
  const tA = useTranslations("dashboard.attendant");
  const locale = useLocale();
  const { user, featureFlags } = useAuth();
  const booking = useBookingPrompt({ lead: conversationLead?.lead, update: conversationLead?.update ?? NO_UPDATE });
  const chatFile = useSendChatFile(conversationId, {
    compressPhotos: hasFeature(featureFlags, "compressAgentPhotos"),
  });
  const canAttach = !web && hasFeature(featureFlags, "attachments");
  const filePreview = hasFeature(featureFlags, "filePreview");
  const canSticker = !web && hasFeature(featureFlags, "stickers");
  const stickers = useStickers(canSticker);
  const [stickerSaves, setStickerSaves] = useState<Record<string, "saving" | "saved" | undefined>>({});
  const quickReplies = useQuickReplies();
  // Quien esta atendiendo (flag attendants): sin nombre no se escribe.
  const perDevice = useAttendant();
  // Cuenta compartida (flag attendantLock): el nombre se pide en cada chat.
  const lock = useAttendantLock(conversationId);
  const attendant = lock.active ? lock : perDevice;
  const needsAttendant = lock.active ? lock.checking || (lock.required && !lock.current) : perDevice.enabled && !perDevice.current;
  const canReact = !web && hasFeature(featureFlags, "messageReactions");
  const { messages, loading, setAgentReaction, refresh: refreshMessages } = useMessages(conversationId, { withAttendant: lock.active || perDevice.enabled, withReactions: canReact, withOrders: hasFeature(featureFlags, "catalogOrders") });
  const { botActive, assignee, status, setState: setControl, refresh: refreshControl } = useConversationControl(
    conversationId,
    { botActive: initialBotActive, assignee: initialAssignee, status: initialStatus }
  );
  // Nombre del agente que la tiene, si NO soy yo. Mientras carga el usuario
  // (user null) no se asume nada: evita mostrar "otro agente" a uno mismo.
  const heldByOther = !botActive && !!assignee && !!user && assignee.id !== user.id;
  const [confirmTakeover, setConfirmTakeover] = useState<string | null>(null);
  const [pickingTemplate, setPickingTemplate] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Lo que eligio el agente se ve al instante; despues manda el realtime.
  const [kindOverride, setKindOverride] = useState<{ from: ContactKind | undefined; kind: ContactKind } | null>(null);
  const kind = kindOverride && kindOverride.from === contactKind ? kindOverride.kind : contactKind;
  const business = kind === "business";
  const [optimistic, setOptimistic] = useState<OptimisticMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  // Los optimistas que ya llegaron por realtime se ocultan (derivado en el
  // render; antes un efecto los borraba del estado y disparaba otro render).
  const pendingOptimistic = useMemo(
    () =>
      optimistic.filter((opt) => {
        if (opt.status === "failed") return true;
        if (opt.media) return !opt.media.path || !messages.some((m) => m.media_url === opt.media?.path);
        return !messages.some(
          (m) =>
            m.role === opt.role &&
            m.content === opt.content &&
            Math.abs(new Date(m.created_at).getTime() - opt.sentAt) < 30_000
        );
      }),
    [optimistic, messages]
  );

  const combined = useMemo(() => {
    const real = messages.map((m) => ({
      key: m.id,
      content: m.content,
      role: m.role,
      createdAt: formatTime(m.created_at, locale),
      sortAt: new Date(m.created_at).getTime(),
      mediaPath: m.media_url,
      mediaType: m.media_type ?? null,
      previewUrl: null as string | null,
      pending: false,
      failed: false,
      delivery: m.delivery_status ?? null,
      errorCode: m.delivery_error_code ?? null,
      senderId: m.sender_id ?? null,
      senderName: m.sender?.full_name || m.sender?.email || null,
      attendantName: m.attendant?.name ?? null,
      templateName: m.template_name ?? null,
      clientReaction: m.client_reaction ?? null,
      agentReaction: m.agent_reaction ?? null,
      order: m.order_data ?? null,
      // Los avisos ("Eliminó un mensaje") no son un mensaje al que reaccionar.
      reactable: isReactable(m) && !parseReaction(m.content) && !parseNotice(m.content),
    }));
    const opt = pendingOptimistic.map((o) => ({
      key: o.id,
      content: o.content,
      role: o.role,
      createdAt: formatTime(new Date(o.sentAt).toISOString(), locale),
      sortAt: o.sentAt,
      mediaPath: null as string | null,
      mediaType: (o.media?.kind ?? null) as string | null,
      previewUrl: o.media?.previewUrl ?? null,
      pending: o.status === "pending",
      failed: o.status === "failed",
      delivery: null,
      errorCode: null,
      senderId: null as string | null,
      senderName: null as string | null,
      attendantName: null as string | null,
      templateName: null as string | null,
      clientReaction: null as string | null,
      agentReaction: null as string | null,
      order: null,
      reactable: false,
    }));
    return groupNotices([...real, ...opt].sort((a, b) => a.sortAt - b.sortAt));
  }, [messages, pendingOptimistic, locale]);

  // Al abrir, salto directo al ultimo mensaje (con los mensajes en cache el
  // scroll suave arrancaba antes del layout y quedaba arriba). Despues, los
  // mensajes nuevos bajan con scroll suave.
  const firstScroll = useRef(true);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || loading) return;
    const behavior = firstScroll.current ? "auto" : "smooth";
    firstScroll.current = false;
    const frame = requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight, behavior }));
    return () => cancelAnimationFrame(frame);
  }, [combined.length, loading]);

  // Ventana de 24h de WhatsApp (CODE-176): texto libre solo hasta 24h despues
  // del ultimo mensaje del cliente. El reloj se actualiza cada minuto.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const lastClient = messages.findLast((m) => m.role === "user");
  const lastClientAt = lastClient ? new Date(lastClient.created_at).getTime() : null;
  const windowLeftMs = lastClientAt === null ? 0 : lastClientAt + WINDOW_MS - now;
  const windowClosed = !web && !loading && windowLeftMs <= 0;
  const windowClosing = !web && !windowClosed && windowLeftMs < WINDOW_WARN_MS;

  // Con la ventana cerrada solo se pide al ir a mandar una plantilla.
  const locked = lock.required && !lock.current && !loading && !botActive && !heldByOther && (!windowClosed || pickingTemplate);

  const handleSend = async (content: string) => {
    const tempId = `opt-${crypto.randomUUID()}`;
    const sentAt = Date.now();
    setOptimistic((prev) => [
      ...prev,
      { id: tempId, content, role: "agent", sentAt, status: "pending" },
    ]);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, attendantId: attendant.current?.id ?? null }),
      });
      const result = await res.json();
      if (res.status === 409 && result.code === "window_closed") throw new Error(t("windowClosedToast"));
      // El admin lo saco de la lista (o nunca eligio): se vuelve a pedir.
      if (result.code === "attendant_required") attendant.forget();
      if (!res.ok) throw new Error(result.error ?? t("errors.send"));
      // success: realtime will deliver the persisted message and dedupe removes the optimistic one
    } catch (err) {
      setOptimistic((prev) =>
        prev.map((o) => (o.id === tempId ? { ...o, status: "failed" } : o))
      );
      toast.error(err instanceof Error ? err.message : t("errors.send"));
    }
  };

  // Fotos/PDFs: aparecen en el chat al instante con animacion de envio. Se
  // suben todos en paralelo (lo lento) y se mandan en orden, uno por mensaje;
  // el texto va con el primero.
  const handleSendFiles = async (files: File[], caption: string) => {
    const base = Date.now();
    const items = files.map((file, i) => {
      const kind = outboundMediaSpec(file.type, true)?.kind ?? "document";
      return {
        file,
        caption: i === 0 ? caption : "",
        opt: {
          id: `opt-${crypto.randomUUID()}`,
          content: outboundMediaContent(kind, file.name, i === 0 ? caption : ""),
          role: "agent" as const,
          sentAt: base + i,
          status: "pending" as const,
          media: { kind, previewUrl: kind === "image" ? URL.createObjectURL(file) : null, path: null },
        },
      };
    });
    setOptimistic((prev) => [...prev, ...items.map((it) => it.opt)]);
    const patch = (id: string, next: Partial<OptimisticMessage> & { path?: string }) =>
      setOptimistic((prev) =>
        prev.map((o) =>
          o.id === id
            ? { ...o, ...next, media: o.media && next.path ? { ...o.media, path: next.path } : o.media }
            : o
        )
      );

    const uploads = items.map((it) => chatFile.upload(it.file));
    for (const [i, it] of items.entries()) {
      try {
        const { path, file } = await uploads[i];
        await chatFile.send(path, file, it.caption, attendant.current?.id ?? null);
        patch(it.opt.id, { path });
      } catch (err) {
        if (err instanceof AttendantRequiredError) attendant.forget();
        patch(it.opt.id, { status: "failed" });
        toast.error(err instanceof Error && err.message ? err.message : t("errors.upload"));
      }
    }
  };

  // Sticker guardado de la agencia: un toque lo manda.
  const handleSendSticker = async (sticker: StickerWithUrl) => {
    const id = `opt-${crypto.randomUUID()}`;
    setOptimistic((prev) => [
      ...prev,
      {
        id,
        content: STICKER_CONTENT,
        role: "agent",
        sentAt: Date.now(),
        status: "pending",
        media: { kind: "sticker", previewUrl: sticker.url, path: null },
      },
    ]);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/sticker`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stickerId: sticker.id, attendantId: attendant.current?.id ?? null }),
      });
      const result = await res.json().catch(() => ({}));
      if (res.status === 409 && result.code === "window_closed") throw new Error(t("windowClosedToast"));
      if (result.code === "attendant_required") attendant.forget();
      if (!res.ok) throw new Error(result.error ?? t("errors.send"));
      const path: string = result.message.media_url;
      setOptimistic((prev) => prev.map((o) => (o.id === id && o.media ? { ...o, media: { ...o.media, path } } : o)));
    } catch (err) {
      setOptimistic((prev) => prev.map((o) => (o.id === id ? { ...o, status: "failed" } : o)));
      toast.error(err instanceof Error ? err.message : t("errors.send"));
    }
  };

  // Un animado pesado tarda unos segundos en convertirse: se ve al instante que
  // se esta guardando, en el mensaje y en el selector.
  const handleSaveSticker = async (messageId: string) => {
    const mark = (state?: "saving" | "saved") => setStickerSaves((prev) => ({ ...prev, [messageId]: state }));
    mark("saving");
    try {
      await stickers.save(messageId);
      mark("saved");
      toast.success(t("stickers.saved"));
    } catch (err) {
      mark(undefined);
      toast.error(err instanceof Error ? err.message : t("stickers.saveError"));
    }
  };

  // Se ve al instante, como en WhatsApp; si no salio, vuelve a la de antes.
  const handleReact = async (messageId: string, emoji: string | null, previous: string | null) => {
    setAgentReaction(messageId, emoji);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, emoji, attendantId: attendant.current?.id ?? null }),
      });
      const result = await res.json().catch(() => ({}));
      if (res.status === 409 && result.code === "window_closed") throw new Error(t("windowClosedToast"));
      if (result.code === "attendant_required") attendant.forget();
      if (!res.ok) throw new Error(result.error ?? t("reactions.error"));
    } catch (err) {
      setAgentReaction(messageId, previous);
      toast.error(err instanceof Error && !(err instanceof TypeError) ? err.message : t("reactions.error"));
    }
  };

  // Que tour es un producto del catalogo. Los pedidos con ese codigo se
  // actualizan en el server; aca se recarga por si Realtime tarda.
  const handleNameProduct = async (messageId: string, code: string, name: string) => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}/order-product`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, code, name }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error ?? t("order.error"));
      await refreshMessages();
      return true;
    } catch (err) {
      toast.error(err instanceof Error && !(err instanceof TypeError) ? err.message : t("order.error"));
      return false;
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    if (!confirm(t("deleteConfirm"))) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}`, { method: "DELETE" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? t("errors.delete"));
      toast.success(t("deleted"));
      router.push(listHref);
    } catch (err) {
      setDeleting(false);
      toast.error(err instanceof Error ? err.message : t("errors.delete"));
    }
  };

  // Sale del chat, como en WhatsApp: abierto se volveria a marcar leido.
  const handleMarkUnread = async () => {
    if (!(await markUnread(conversationId))) {
      toast.error(t("errors.update"));
      return;
    }
    toast.success(t("markedUnread"));
    router.push(listHref);
  };

  // Tomar control / devolver al bot. Sin `force`, si otro agente la tiene la
  // API responde 409 y se pide confirmacion antes de quitarsela.
  const setBotActiveRemote = async (next: boolean, force = false) => {
    if (toggling) return;
    setToggling(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bot_active: next, force }),
      });
      const result = await res.json();
      if (res.status === 409 && result.code === "taken") {
        setConfirmTakeover(result.holder ?? t("anotherAgent"));
        await refreshControl();
        return;
      }
      if (!res.ok) throw new Error(result.error ?? t("errors.update"));
      setControl({
        botActive: next,
        status: "open",
        assignee: next || !user ? null : { id: user.id, name: t("you") },
      });
      setConfirmTakeover(null);
      await refreshControl();
      toast.success(next ? t("returnedToBot") : t("nowInControl"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errors.update"));
    } finally {
      setToggling(false);
    }
  };

  // Ciclo de vida (CODE-162): resolver deja el bot activo y sin agente; si el
  // cliente vuelve a escribir, el webhook reabre la conversacion.
  const setStatusRemote = async (next: "resolved" | "open") => {
    if (toggling) return;
    setToggling(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? t("errors.update"));
      await refreshControl();
      toast.success(next === "resolved" ? t("resolvedToast") : t("reopenedToast"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errors.update"));
    } finally {
      setToggling(false);
    }
  };

  // "Es negocio" / "Es cliente": negocio apaga el bot con ese contacto para
  // siempre y lo pasa a la pestaña Negocios.
  const setKindRemote = async (next: ContactKind) => {
    if (toggling) return;
    setToggling(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/kind`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: next }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? t("errors.update"));
      setKindOverride({ from: contactKind, kind: next });
      await refreshControl();
      toast.success(next === "business" ? t("markedBusiness") : t("markedCustomer"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errors.update"));
    } finally {
      setToggling(false);
    }
  };

  const handleToggleBot = () => {
    if (heldByOther && assignee) {
      setConfirmTakeover(assignee.name);
      return;
    }
    // Esperando agente (bot pausado, sin dueño): el boton toma la
    // conversacion en vez de devolverla al bot.
    if (!botActive && !assignee) {
      setBotActiveRemote(false);
      return;
    }
    setBotActiveRemote(!botActive);
  };

  const banner =
    status === "resolved"
      ? { tone: "slate", text: t("resolvedBanner") }
      : status === "pending" && !assignee
        ? { tone: "red", text: t("pendingBanner") }
        : botActive
          ? { tone: "green", text: t("botBanner") }
          : heldByOther && assignee
            ? { tone: "indigo", text: t("otherAgentBanner", { name: assignee.name }) }
            : { tone: "amber", text: t("agentBanner") };

  return (
    <div style={{ display: "flex", height: "100%", flexDirection: "column", background: "var(--surface-2)" }}>
      {/* Encabezado. Los textos de los botones dependen del ancho del chat
          (container query), no de la pantalla: con la bandeja y la ficha
          abiertas el chat es angosto aunque la pantalla sea grande. */}
      {/* Angosto (celular): las acciones bajan a una segunda fila para que el
          nombre no quede aplastado ni la fila se salga de la pantalla. */}
      <header className="@container px-5 py-4 max-[820px]:px-3 max-[820px]:py-3" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 10, borderBottom: "1px solid var(--border)" }}>
        {/* Celular: volver a la bandeja (la bandeja y el chat no entran juntos) */}
        <Link href={listHref} aria-label={t("backToList")} className={buttonClassName({ variant: "ghost", size: "sm", iconOnly: true, className: "tf-mobile-only" })}>
          <Icon icon={ChevronLeft} />
        </Link>
        <Avatar size={36} style={{ fontSize: 12 }}>
          {contactName ? contactName.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase() : "#"}
        </Avatar>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="tf-row" style={{ flexWrap: "nowrap", minWidth: 0 }}>
            <span className="item-title" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{contactName || contactPhone}</span>
            {channel && <span className="hidden shrink-0 @xl:inline-flex"><ChannelIcon channel={channel} variant="pill" /></span>}
            {business && (
              <span title={t("businessHint")}>
                <Chip tone="negocio">{t("businessBadge")}</Chip>
              </span>
            )}
          </span>
          <span className="mono" style={{ color: "var(--text-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{subtitle || contactPhone}</span>
        </div>
        <div className="tf-row tf-chat-actions @max-3xl:w-full" style={{ flexWrap: "nowrap", flex: "none", minWidth: 0 }}>
          {status === "resolved" ? (
            <>
              <Chip tone="neutral" className="hidden @lg:inline-flex">{t("resolvedChip")}</Chip>
              <Button variant="secondary" icon={RefreshCw} onClick={() => setStatusRemote("open")} disabled={toggling} className="tf-chat-take">
                {t("reopen")}
              </Button>
            </>
          ) : (
            <>
              {/* Negocio: el bot no le responde, no hay "Devolver al bot". */}
              {!(business && !botActive && !heldByOther && assignee) && (
                <TakeControlButton botActive={botActive} heldByOther={heldByOther} unassigned={!assignee} onToggle={handleToggleBot} className="tf-chat-take" />
              )}
              <AssignMenu conversationId={conversationId} assignee={assignee} onAssigned={() => void refreshControl()} />
              <Button variant="secondary" icon={Check} onClick={() => (booking.signal ? booking.askBeforeResolve() : void setStatusRemote("resolved"))} disabled={toggling} title={t("resolve")} aria-label={t("resolve")} className="tf-btn-collapse">
                <span className="tf-btn-label">{t("resolve")}</span>
              </Button>
            </>
          )}
          {booking.canBook && (
            <Button variant="success" onClick={() => void booking.book()} disabled={booking.busy} className="tf-chat-book">
              {t("booking.mark")}
            </Button>
          )}
          {leadButton}
          <div style={{ position: "relative", marginLeft: "auto" }} ref={menuRef}>
            <Button variant="ghost" iconOnly icon={Ellipsis} onClick={() => setMenuOpen((v) => !v)} title={t("moreOptions")} aria-label={t("moreOptions")} aria-expanded={menuOpen} />
            {menuOpen && (
              <div className="tf-menu" role="menu" style={{ right: 0, top: 40 }}>
                {hasFeature(featureFlags, "markUnread") && (
                  <button
                    type="button"
                    role="menuitem"
                    className="tf-menu-item"
                    onClick={() => { setMenuOpen(false); void handleMarkUnread(); }}
                  >
                    <Icon icon={MailOpen} />
                    {t("markUnread")}
                  </button>
                )}
                {kind && (
                  <button
                    type="button"
                    role="menuitem"
                    className="tf-menu-item"
                    onClick={() => { setMenuOpen(false); void setKindRemote(business ? "customer" : "business"); }}
                    disabled={toggling}
                  >
                    <Icon icon={business ? User : Handshake} />
                    {business ? t("markCustomer") : t("markBusiness")}
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  className="tf-menu-item tf-menu-item--danger"
                  onClick={() => { setMenuOpen(false); handleDelete(); }}
                  disabled={deleting}
                >
                  <Icon icon={Trash2} />
                  {deleting ? t("deleting") : t("deleteConversation")}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Referencia de la vista previa de archivos, que tapa todo menos el encabezado. */}
      <div style={{ position: "relative", display: "flex", flex: 1, minHeight: 0, flexDirection: "column" }}>
      {confirmTakeover && (
        <div style={{ padding: "12px 20px 0" }}>
          <Alert
            tone="warning"
            title={t("takeOverConfirm", { name: confirmTakeover })}
            actions={
              <>
                <Button variant="ghost" size="sm" onClick={() => setConfirmTakeover(null)}>{t("cancel")}</Button>
                <Button variant="primary" size="sm" onClick={() => setBotActiveRemote(false, true)} disabled={toggling}>{t("takeOverYes")}</Button>
              </>
            }
          />
        </div>
      )}

      {/* Mensajes */}
      <div ref={scrollRef} className="tf-chat" style={{ flex: 1, overflowY: "auto", padding: 20 }}>
        {loading ? (
          <ChatMessagesSkeleton />
        ) : combined.length === 0 ? (
          <div className="body" style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "var(--text-3)" }}>{t("noMessages")}</div>
        ) : (
          combined.map((msg, i) => (
            <Fragment key={msg.key}>
              {(i === 0 || dayKey(combined[i - 1].sortAt) !== dayKey(msg.sortAt)) && (
                <SystemMessage icon={Calendar} role="separator">
                  {dayLabel(msg.sortAt, locale, t("today"), t("yesterday"))}
                </SystemMessage>
              )}
              <MessageBubble
                content={msg.content}
                count={msg.count}
                role={msg.role}
                createdAt={msg.createdAt}
                mediaPath={msg.mediaPath}
                mediaType={msg.mediaType}
                previewUrl={msg.previewUrl}
                pending={msg.pending}
                failed={msg.failed}
                delivery={msg.delivery}
                errorCode={msg.errorCode}
                senderId={msg.senderId}
                senderName={msg.senderName}
                attendantName={msg.attendantName}
                templateName={msg.templateName}
                stickers={canSticker}
                order={msg.order}
                onNameProduct={(code, name) => handleNameProduct(msg.key, code, name)}
                reactions={
                  canReact
                    ? {
                        client: msg.clientReaction,
                        agent: msg.agentReaction,
                        clientName: contactName || contactPhone,
                        // Reaccionar es mandar algo: mismas reglas que escribir.
                        enabled: msg.reactable && !botActive && !heldByOther && !needsAttendant && !windowClosed,
                        onReact: (emoji) => void handleReact(msg.key, emoji, msg.agentReaction),
                      }
                    : undefined
                }
                stickerSave={stickerSaves[msg.key]}
                // Los que salieron del panel ya estan (o estuvieron) en la lista.
                onSaveSticker={canSticker && msg.mediaPath && !msg.senderId ? () => void handleSaveSticker(msg.key) : undefined}
              />
            </Fragment>
          ))
        )}
        {/* Estado: resuelta / esperando agente / bot / yo / otro agente */}
        {!loading && (
          <SystemMessage icon={BANNER_ICON[banner.tone]} className={banner.tone === "red" ? "tf-sys--alert" : undefined}>
            {banner.text}
          </SystemMessage>
        )}
      </div>

      {insight}
      {conversationLead?.lead && (
        <BookingPrompt key={conversationLead.lead.id} booking={booking} lead={conversationLead.lead} onResolve={() => void setStatusRemote("resolved")} />
      )}

      {/* Cuenta compartida: sin tocar un nombre no hay campo para escribir. Lo
          escrito queda guardado (el campo se esconde, no se desmonta). */}
      {locked && <AttendantLock attendants={lock.attendants} loading={lock.loading} onChoose={lock.choose} onAdd={lock.add} />}

      {/* Campo para escribir: solo con el control de la conversacion */}
      <div style={{ display: locked ? "none" : "contents" }} onKeyDownCapture={lock.touch} onPointerDownCapture={lock.touch}>
      {windowClosed && pickingTemplate ? (
        <TemplatePicker conversationId={conversationId} contactName={contactName} lock={lock} onClose={() => setPickingTemplate(false)} />
      ) : windowClosed ? (
        <div style={{ padding: "16px 20px 20px" }}>
          <WindowNotice
            title={t("windowClosedTitle")}
            action={
              !heldByOther && (
                <Button variant="primary" icon={Send} onClick={() => setPickingTemplate(true)}>
                  {t("sendTemplate")}
                </Button>
              )
            }
          >
            {t("windowClosedTemplateBody")}
          </WindowNotice>
        </div>
      ) : (
        <>
          {windowClosing && !botActive && !heldByOther && (
            <p className="caption" style={{ margin: 0, padding: "8px 20px 0", color: "var(--warning-text)" }}>
              {t("windowClosing", { left: t("timeLeft", splitLeft(windowLeftMs)) })}
            </p>
          )}
          {web && !botActive && !heldByOther && (
            <p className="caption" style={{ margin: 0, padding: "8px 20px 0", color: "var(--text-2)" }}>
              {contactEmail ? t("webReplyEmail", { email: contactEmail }) : t("webReplyNoEmail")}
            </p>
          )}
          {!botActive && !heldByOther && <AttendantBar />}
          {!botActive && !heldByOther && lock.current && (
            <p className="caption" style={{ margin: 0, padding: "8px 20px 0", color: "var(--text-3)" }}>{tA("answeringAs", { name: lock.current.name })}</p>
          )}
          <ChatInput
            onSend={handleSend}
            onSendFiles={canAttach ? handleSendFiles : undefined}
            quickReplies={quickReplies.enabled ? quickReplies : undefined}
            filePreview={filePreview}
            extraAction={
              canSticker && (
                <StickerPicker
                  stickers={stickers.stickers}
                  loading={stickers.loading}
                  saving={Object.values(stickerSaves).includes("saving")}
                  error={stickers.error}
                  disabled={botActive || heldByOther || needsAttendant}
                  onSend={(s) => void handleSendSticker(s)}
                  onUpload={stickers.upload}
                  onRemove={stickers.remove}
                />
              )
            }
            disabled={botActive || heldByOther || needsAttendant}
            placeholder={
              needsAttendant && !botActive && !heldByOther
                ? tA("required")
                : botActive
                ? t("takeControlPlaceholder")
                : heldByOther && assignee
                  ? t("heldByOtherPlaceholder", { name: assignee.name })
                  : t(quickReplies.enabled ? "typePlaceholderQuick" : "typePlaceholder")
            }
          />
        </>
      )}
      </div>
      </div>
    </div>
  );
}

const BANNER_ICON: Record<string, LucideIcon> = {
  green: Bot,
  indigo: UserCheck,
  amber: Hand,
  red: CircleAlert,
  slate: Check,
};
