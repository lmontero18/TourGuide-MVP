"use client";

import ChannelFilter, { type Channel } from "@/components/conversations/ChannelFilter";
import ChannelIcon from "@/components/conversations/ChannelIcon";
import CountryFlag from "@/components/conversations/CountryFlag";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import ConversationListSkeleton from "./ConversationListSkeleton";
import { useAuth } from "@/hooks/useAuth";
import { useLeads, type LeadWithContact } from "@/hooks/useLeads";
import { useConversationsContext } from "@/components/providers/ConversationsProvider";
import type { ConversationListItem } from "@/hooks/useConversations";
import { STAGE_KEY, TEMPERATURE, TEMP_KEY, formatMoney, isCurrentLead } from "@/components/leads/leadMeta";
import { Bot, Clock, Flame } from "lucide-react";
import { Avatar, Badge, Button, Chip, Icon, SearchInput, Segmented, StageChip, TempChip } from "@/components/ui/tourfy";
import { noticeText, parseReaction } from "@/lib/whatsapp/placeholders";
import { countUnread } from "@/lib/unread";
import { track } from "@/lib/usage/client";
import { pendingBookingSignal } from "@/lib/leads/bookingSignal";
import { hasFeature, hasProFeature } from "@/lib/features";

// Bandeja por lo que hay que hacer (prueba de diseno, flag inboxPreview):
// "Por responder" = le toca al equipo: el cliente escribio ultimo y no lo
// tiene el bot, o el bot la paso al equipo y nadie la tomo (ahi el ultimo
// mensaje es del bot, "te paso con el equipo"). "Mias" = asignadas a mi.
// "Todas" incluye las resueltas, marcadas con su etiqueta. "Negocios" (flag
// businessContacts): agencias, proveedores y socios; no entran en "Por
// responder" para que esa cola sea solo de clientes.
type Tab = "toAnswer" | "mine" | "business" | "all";
const BASE_TABS: Tab[] = ["toAnswer", "mine", "all"];
const BUSINESS_TABS: Tab[] = ["toAnswer", "mine", "business", "all"];
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

// Le toca al equipo responder (cliente o negocio).
const isWaiting = (c: ConversationListItem) =>
  c.status !== "resolved" &&
  !c.botActive &&
  (c.lastRole === "user" || (c.status === "pending" && !c.assignee));

function tabFilters(me: string | undefined, splitBusiness: boolean): Record<Tab, (c: ConversationListItem) => boolean> {
  const isBusiness = (c: ConversationListItem) => splitBusiness && c.contactKind === "business";
  return {
    toAnswer: (c) => isWaiting(c) && !isBusiness(c),
    mine: (c) => c.status !== "resolved" && !!me && c.assignee?.id === me && !isBusiness(c),
    business: isBusiness,
    // Con negocios aparte (menu "Conversaciones de negocios"), Todas es solo clientes.
    all: (c) => !isBusiness(c),
  };
}

function initials(name: string | null) {
  if (!name) return "#";
  return name.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

function waitedMs(c: ConversationListItem, now: number) {
  return c.lastMessageIso ? now - new Date(c.lastMessageIso).getTime() : 0;
}

// Rojo pasado un dia, amarillo pasadas 4 horas, gris antes.
function waitTone(ms: number) {
  if (ms >= DAY_MS) return "tf-chip--wait-late";
  if (ms >= 4 * HOUR_MS) return "tf-chip--wait-mid";
  return "";
}

type ShortT = (key: "min" | "h" | "d", values: { count: number }) => string;

function shortDuration(ms: number, t: ShortT) {
  const min = Math.max(1, Math.floor(ms / 60_000));
  if (min < 60) return t("min", { count: min });
  const h = Math.floor(min / 60);
  if (h < 24) return t("h", { count: h });
  return t("d", { count: Math.floor(h / 24) });
}

// Hora si es de hoy, "Ayer", dia de la semana esta semana, fecha si no.
function stamp(iso: string | null, locale: string, yesterday: string, now: number) {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date(now);
  if (d.toDateString() === today.toDateString()) return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === new Date(now - DAY_MS).toDateString()) return yesterday;
  if (now - d.getTime() < 6 * DAY_MS) {
    const day = d.toLocaleDateString(locale, { weekday: "short" });
    return day.charAt(0).toUpperCase() + day.slice(1);
  }
  return d.toLocaleDateString(locale, { day: "numeric", month: "short" });
}

export default function InboxList({ activeId }: { activeId?: string }) {
  const { user, orgId, loading: authLoading, featureFlags } = useAuth();
  const splitBusiness = hasFeature(featureFlags, "businessContacts");
  const asksBooking = hasFeature(featureFlags, "bookingPrompt") && hasProFeature(featureFlags, "leadsBoard");
  // Bandeja ordenada (flag tidyInbox): canal en un menu junto al titulo, las tres
  // vistas en una linea y una sola linea de etiquetas por chat.
  const tidy = hasFeature(featureFlags, "tidyInbox");
  const tabs = BASE_TABS;
  const inTab = useMemo(() => tabFilters(user?.id, splitBusiness), [user?.id, splitBusiness]);
  const { conversations, loading } = useConversationsContext();
  const { leads } = useLeads(orgId);
  const t = useTranslations("dashboard.inbox");
  const tStage = useTranslations("dashboard.leads.stages");
  const tChat = useTranslations("dashboard.chat");
  const locale = useLocale();
  const [clientTab, setTab] = useState<Tab>("toAnswer");
  // /conversations/business: la bandeja de negocios (entrada propia en el menu).
  const pathname = usePathname();
  const businessView = splitBusiness && pathname.startsWith("/conversations/business");
  const tab: Tab = businessView ? "business" : clientTab;
  const base = businessView ? "/conversations/business" : "/conversations";
  const [search, setSearch] = useState("");
  // Con un solo canal (sin chat web) la bandeja no cambia: ni filtro ni iconos.
  const channels = useMemo(() => conversations.some((c) => c.channel === "web"), [conversations]);
  const [pickedChannel, setChannel] = useState<Channel>("all");
  // Con tidyInbox, Negocios no lleva filtro de canal (esos escriben por WhatsApp).
  const channel: Channel = channels && !(tidy && businessView) ? pickedChannel : "all";
  // "Ahora" se mueve cada minuto para que los "Esperando X" avancen solos.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  // La oportunidad mas reciente de cada conversacion (useLeads viene ordenado
  // por updated_at desc).
  const leadByConversation = useMemo(() => {
    const map = new Map<string, LeadWithContact>();
    for (const l of leads ?? []) if (l.conversation_id && !map.has(l.conversation_id)) map.set(l.conversation_id, l);
    return map;
  }, [leads]);

  // Con tidyInbox los numeros son los del canal elegido, igual que la lista.
  const counted = useMemo(
    () => (tidy && channel !== "all" ? conversations.filter((c) => c.channel === channel) : conversations),
    [conversations, tidy, channel]
  );
  const counts = useMemo(
    () => Object.fromEntries(BUSINESS_TABS.map((k) => [k, counted.filter(inTab[k]).length])) as Record<Tab, number>,
    [counted, inTab]
  );
  // Chats sin leer de cada canal: la misma cuenta que el numero del menu lateral.
  const unreadByChannel = useMemo(() => {
    const count = (ch: string) => countUnread(conversations.filter((c) => c.channel === ch), splitBusiness).customers;
    return { whatsapp: count("whatsapp"), web: count("web") };
  }, [conversations, splitBusiness]);
  // Los que atiende el bot: lo dice "Por responder" cuando esta vacia.
  const withBot = useMemo(
    () => counted.filter((c) => inTab.all(c) && c.botActive && c.status !== "resolved").length,
    [counted, inTab]
  );
  // Negocios esperando respuesta: el punto rojo y el numero de su pestaña.
  const businessWaiting = useMemo(
    () => conversations.filter((c) => inTab.business(c) && isWaiting(c)).length,
    [conversations, inTab]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = conversations.filter((c) => {
      // Con tidyInbox, buscar mira en todos los chats y no solo en la vista abierta.
      if (!inTab[tidy && q && tab !== "business" ? "all" : tab](c)) return false;
      if (channel !== "all" && c.channel !== channel) return false;
      if (!q) return true;
      const lead = leadByConversation.get(c.id);
      return (
        (c.contactName?.toLowerCase().includes(q) ?? false) ||
        c.contactPhone.includes(q) ||
        c.lastMessage.toLowerCase().includes(q) ||
        (lead?.tour_interest?.toLowerCase().includes(q) ?? false)
      );
    });
    // La lista ya viene del mensaje mas reciente al mas viejo (useConversations)
    // y asi se muestra en todas las pestañas (pedido de Luis, 30/12). Negocios:
    // primero los que esperan respuesta, porque no tiene pestaña "Por responder".
    if (tab === "business") return [...list.filter(isWaiting), ...list.filter((c) => !isWaiting(c))];
    return list;
  }, [conversations, tab, channel, search, leadByConversation, inTab, tidy]);

  const isLoading = authLoading || loading;
  const pickTab = (k: Tab) => {
    setTab(k);
    track("inbox_filter", { filter: k });
  };
  const pickChannel = (next: Channel) => {
    setChannel(next);
    track("inbox_filter", { filter: `channel_${next}` });
  };
  const tTemp = useTranslations("dashboard.leads.temperature");

  return (
    <section aria-label={t("title")} style={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0, background: "var(--surface-1)" }}>
      <div style={{ padding: "24px 16px 12px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <h1 className="page-title" style={{ margin: 0 }}>{businessView ? t("businessTitle") : t("title")}</h1>
          {tidy && channels && !businessView && <ChannelFilter value={channel} onChange={pickChannel} unread={unreadByChannel} />}
          {(!tidy || businessView) && <span className="caption" style={{ color: "var(--text-3)", whiteSpace: "nowrap" }}>
            {businessView
              ? businessWaiting > 0 ? t("toAnswerCount", { count: businessWaiting }) : t("nobodyWaiting")
              : counts.toAnswer > 0 ? t("toAnswerCount", { count: counts.toAnswer }) : t("nobodyWaiting")}
          </span>}
        </div>
        {!businessView && tidy && (
          <Segmented
            className="tf-seg--fill"
            label={t("filterLabel")}
            value={tab}
            onChange={pickTab}
            options={tabs.map((value) => ({
              value,
              label: value === "toAnswer" && counts.toAnswer > 0
                ? <>{t("tabs.toAnswer")} <Badge attention>{counts.toAnswer}</Badge></>
                : t(value === "mine" ? "tabs.mineShort" : `tabs.${value}`),
            }))}
          />
        )}
        {!businessView && !tidy && (
        <div role="group" aria-label={t("filterLabel")} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {tabs.map((k) => {
            const selected = tab === k;
            const count = k === "business" ? businessWaiting : counts[k];
            const attention = (k === "toAnswer" && counts.toAnswer > 0) || (k === "business" && businessWaiting > 0);
            return (
              <button
                key={k}
                type="button"
                aria-pressed={selected}
                className="tf-inbox-tab"
                onClick={() => pickTab(k)}
              >
                <span className="label" style={{ color: selected ? "var(--text)" : "var(--text-2)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>{t(`tabs.${k}`)}</span>
                {(k !== "business" || businessWaiting > 0) && <Badge attention={attention}>{count}</Badge>}
              </button>
            );
          })}
        </div>
        )}
        {channels && !tidy && (
          <Segmented
            label={t("channelLabel")}
            value={channel}
            onChange={pickChannel}
            options={(["all", "whatsapp", "web"] as const).map((value) => ({ value, label: t(`channels.${value}`) }))}
          />
        )}
        <SearchInput
          label={t("searchLabel")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          // Una vez por busqueda (al salir del campo), no por tecla. Sin el texto.
          onBlur={() => search.trim() && track("inbox_search")}
          placeholder={t("search")}
        />
      </div>

      <div style={{ padding: "0 8px 16px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto", flex: 1, minHeight: 0 }}>
        {isLoading ? (
          <ConversationListSkeleton />
        ) : filtered.length === 0 && tidy && search.trim() ? (
          <p className="body" style={{ margin: 0, padding: "48px 24px", textAlign: "center", color: "var(--text-2)" }}>{t("noResults")}</p>
        ) : filtered.length === 0 && tidy && tab === "toAnswer" && withBot > 0 ? (
          // Sin esto parecia que no habia chats: los tiene el bot.
          <div style={{ padding: "48px 24px", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <p className="body" style={{ margin: 0, textAlign: "center", color: "var(--text-2)" }}>
              {t("emptyWithBot", { count: withBot })}
            </p>
            <Button variant="secondary" size="sm" onClick={() => pickTab("all")}>{t("seeAll")}</Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="body" style={{ margin: 0, padding: "48px 24px", textAlign: "center", color: "var(--text-2)" }}>
            {t(`empty.${tab}`)}
          </p>
        ) : (
          filtered.map((c) => {
            const business = inTab.business(c);
            const found = business ? undefined : leadByConversation.get(c.id);
            const lead = found && isCurrentLead(found, c.lastMessageIso) ? found : undefined;
            const waiting = isWaiting(c) ? waitedMs(c, now) : null;
            const reaction = parseReaction(c.lastMessage);
            const preview = reaction
              ? [reaction.emoji, tChat(reaction.removed ? "reactionRemoved" : "reacted")].filter(Boolean).join(" ")
              : noticeText(c.lastMessage, (kind, count) => tChat(`notices.${kind}`, { count })) ?? c.lastMessage;
            const active = c.id === activeId;
            const unread = c.unreadCount > 0;
            return (
              <Link
                key={c.id}
                href={`${base}/${c.id}`}
                prefetch={false}
                aria-current={active ? "true" : undefined}
                className="tf-inbox-item"
              >
                <span style={{ position: "relative", flex: "none", alignSelf: "flex-start" }}>
                  <Avatar size={36} style={{ fontSize: 12, ...(unread ? { background: "var(--accent)", color: "var(--on-accent)" } : {}) }}>
                    {initials(c.contactName)}
                  </Avatar>
                  {channels && <span style={{ position: "absolute", right: -4, bottom: -2 }}><ChannelIcon channel={c.channel} /></span>}
                </span>
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                  <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span className="item-title" style={{ flex: 1, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: unread ? 600 : 500 }}>
                      {c.contactName || c.contactPhone}
                      <CountryFlag phone={c.contactPhone} />
                    </span>
                    <span className="caption" style={{ color: "var(--text-3)", flex: "none" }}>
                      {stamp(c.lastMessageIso, locale, t("yesterday"), now)}
                    </span>
                    {/* Junto a la hora: en la fila de etiquetas se iba solo a otra linea cuando no entraba. */}
                    {/* Mensajes sin leer, como en WhatsApp. El marcado a mano no tiene numero: punto. */}
                    {tidy && unread && !(c.markedUnread && c.unreadCount === 1) ? (
                      <Badge attention className="tf-badge--sm">
                        <span aria-hidden="true">{c.unreadCount > 99 ? "99+" : c.unreadCount}</span>
                        <span className="tf-sr">{t("unreadMessages", { count: c.unreadCount })}</span>
                      </Badge>
                    ) : unread && <span className="tf-badge tf-badge--dot" style={{ flex: "none" }} aria-label={t("unread")} role="img" />}
                  </span>
                  <span className="body" style={{ color: unread ? "var(--text)" : "var(--text-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {lead?.tour_interest || preview}
                  </span>
                  <span className="tf-row" style={tidy ? { flexWrap: "nowrap" } : undefined}>
                    {waiting !== null && (
                      <Chip tone="neutral" icon={Clock} className={waitTone(waiting)}>
                        {tidy ? (
                          <>
                            <span className="tf-sr">{t("waiting", { time: shortDuration(waiting, t) })}</span>
                            <span aria-hidden="true">{shortDuration(waiting, t)}</span>
                          </>
                        ) : t("waiting", { time: shortDuration(waiting, t) })}
                      </Chip>
                    )}
                    {business && <Chip tone="negocio">{t("businessTag")}</Chip>}
                    {lead && asksBooking && pendingBookingSignal(lead) ? (
                      <StageChip stage="reservado">{tChat("booking.chip")}</StageChip>
                    ) : lead && (
                      <StageChip stage={STAGE_KEY[lead.status]}>
                        {lead.status === "converted" && lead.amount != null
                          ? `${tStage(lead.status)} - ${formatMoney(lead.amount, lead.currency, locale)}`
                          : tStage(lead.status)}
                      </StageChip>
                    )}
                    {tidy && lead?.intent && TEMP_KEY[lead.intent] === "caliente" && lead.status !== "converted" && lead.status !== "lost" && (
                      // Solo lo caliente, y solo el icono: la temperatura completa esta en la ficha.
                      <span title={tTemp(TEMPERATURE[lead.intent].key)} style={{ display: "inline-flex", color: "var(--danger-text)" }}>
                        <Icon icon={Flame} small />
                        <span className="tf-sr">{tTemp(TEMPERATURE[lead.intent].key)}</span>
                      </span>
                    )}
                    {!tidy && lead?.intent && lead.status !== "converted" && lead.status !== "lost" && (
                      <TempChip temp={TEMP_KEY[lead.intent]}>{tTemp(TEMPERATURE[lead.intent].key)}</TempChip>
                    )}
                    {c.status === "resolved" && <Chip tone="neutral">{t("resolved")}</Chip>}
                    {c.botActive && c.status !== "resolved" && <Chip tone="bot" icon={Bot}>{t("bot")}</Chip>}
                    {!c.botActive && c.assignee && (
                      // Iniciales del agente: el nombre completo no entra junto a las etiquetas.
                      <span title={c.assignee.name} style={{ marginLeft: "auto" }}>
                        <Avatar size={20} style={{ fontSize: 9 }}>{initials(c.assignee.name)}</Avatar>
                      </span>
                    )}
                  </span>
                </span>
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}
