"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import ChatWindow from "@/components/chat/ChatWindow";
import ChatSkeleton from "@/components/chat/ChatSkeleton";
import { useState } from "react";
import { Button } from "@/components/ui/tourfy";
import BookingPrompt from "@/components/chat/BookingPrompt";
import ChatInsight from "@/components/chat/ChatInsight";
import ConversationLeadButton from "@/components/leads/ConversationLeadButton";
import ConversationLeadPanel from "@/components/leads/ConversationLeadPanel";
import { toAssignee } from "@/lib/assignee";
import { hasFeature } from "@/lib/features";
import { useAuth } from "@/hooks/useAuth";
import { useConversationDetail } from "@/hooks/useConversationDetail";
import { useConversationLead } from "@/hooks/useLeads";
import { useConversationsContext } from "@/components/providers/ConversationsProvider";
import { cleanText } from "@/lib/leads/emptyValue";
import { isCurrentLead } from "@/components/leads/leadMeta";
import { findEmail, WEB_CHANNEL } from "@/lib/webchat/config";

export default function ConversationDetailPage() {
  const params = useParams();
  const t = useTranslations("dashboard.chat");
  const tChannel = useTranslations("dashboard.inbox.channels");
  const id = params.id as string;
  const { data: conv, isPending, isError } = useConversationDetail(id);
  const conversationLead = useConversationLead(id);
  const { featureFlags } = useAuth();
  const showPanel = hasFeature(featureFlags, "leadPanel");
  // Prueba del diseno nuevo de la bandeja (flag inboxPreview).
  const preview = hasFeature(featureFlags, "inboxPreview");
  const { conversations } = useConversationsContext();
  const item = conversations.find((c) => c.id === id);
  // Cliente o negocio (flag businessContacts). La lista lo trae al dia por
  // realtime; mientras carga, el de la cabecera.
  const contactKind = hasFeature(featureFlags, "businessContacts") ? (item?.contactKind ?? conv?.contact?.kind) : undefined;
  // Un negocio no lleva ficha de lead.
  const business = contactKind === "business";

  const [dismissed, setDismissed] = useState(false);
  const [asking, setAsking] = useState(false);
  const l = conversationLead.lead;
  const open = !business && !!l && l.status !== "converted" && l.status !== "lost";
  const reason = (l?.metadata as { booking_signal?: string } | undefined)?.booking_signal ?? null;
  const prompt = open && (asking || (!!reason && !dismissed));

  // La bandeja vive en conversations/layout.tsx: aca solo el chat.
  // Una conversacion ya abierta sale de la cache de TanStack Query al instante.
  if (isPending) return <ChatSkeleton />;
  if (isError || !conv) {
    return (
      <div className="body" style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "var(--text-3)" }}>
        {t("notFound")}
      </div>
    );
  }
  const contactPhone = conv.contact?.phone ?? "";
  // La lista lo trae al dia por realtime (un visitante que dijo su nombre).
  const contactName = item?.contactName ?? conv.contact?.name ?? null;
  // El visitante de la pagina no tiene telefono: en su lugar, de donde llego.
  const contactLine = conv.contact?.channel === WEB_CHANNEL ? tChannel("web") : contactPhone;
  const lead = conversationLead.lead;
  const tour = lead && isCurrentLead(lead, item?.lastMessageIso ?? null) ? cleanText(lead.tour_interest) : null;
  return (
    <div style={{ display: "flex", height: "100%" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <ChatWindow
          key={conv.id}
          conversationId={conv.id}
          contactName={contactName}
          contactPhone={contactPhone}
          initialBotActive={conv.bot_active}
          initialStatus={conv.status}
          initialAssignee={toAssignee(conv.assigned_agent)}
          bookButton={open && !prompt ? <Button variant="success" onClick={() => setAsking(true)}>Marcar reservado</Button> : undefined}
          bookingPrompt={prompt ? <BookingPrompt key={String(asking)} {...conversationLead} reason={reason} editing={asking} onDismiss={() => { setDismissed(true); setAsking(false); }} /> : undefined}
          leadButton={business ? undefined : <ConversationLeadButton {...conversationLead} className={showPanel ? "tf-conv-wide-hide" : ""} />}
          subtitle={preview && tour ? `${tour} · ${contactLine}` : contactLine}
          channel={preview ? conv.contact?.channel : undefined}
          contactEmail={findEmail(lead?.metadata?.email)}
          contactKind={contactKind}
          insight={
            preview ? (
              <ChatInsight
                className={showPanel && !business ? "tf-conv-wide-hide" : undefined} key={conv.id} lead={conversationLead.lead} item={item} contactName={contactName} />
            ) : undefined
          }
        />
      </div>
      {showPanel && !business && (
        <ConversationLeadPanel
          key={conv.id}
          {...conversationLead}
          contactName={contactName}
          contactPhone={contactPhone}
          lastMessageIso={item?.lastMessageIso ?? null}
        />
      )}
    </div>
  );
}
