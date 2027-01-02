"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  Banknote,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  ChartColumn,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  CircleAlert,
  CircleDollarSign,
  Clock,
  Copy,
  Download,
  Ellipsis,
  FileText,
  Flame,
  Gift,
  Globe,
  Hand,
  Handshake,
  HeartHandshake,
  IdCard,
  Languages,
  Mail,
  Map,
  MapPin,
  MessageCircle,
  MessageSquare,
  Moon,
  Paperclip,
  Send,
  Settings,
  Sparkles,
  Sticker,
  Sun,
  User,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import ChannelIcon from "@/components/conversations/ChannelIcon";
import CountryFlag from "@/components/conversations/CountryFlag";
import { STAGE_COLOR, STAGE_KEY, formatMoney } from "@/components/leads/leadMeta";
import BusinessMetrics from "@/components/metrics/BusinessMetrics";
import { Alert, Avatar, Badge, Button, Chip, Icon, Message, PageHeader, SearchInput, Segmented, SelectField, StageChip, SystemMessage, Tabs, TempChip } from "@/components/ui/tourfy";
import type { LandingContent } from "@/lib/landing/content";
import type { DemoChat, DemoState } from "@/lib/landing/demoScript";
import { orgInitials } from "@/lib/orgLogo";
import { formatPhone } from "@/lib/utils";
import type { BusinessMetrics as BusinessData, TeamMetrics } from "@/types";
import { useLandingTheme } from "./ThemeToggle";
import "@/styles/tourfy/app.css";

// La pantalla de la demo del hero: copia del panel real (pedido de Luis,
// 1/1/2027: "tiene que ser una copia exacta"). Mismas clases, textos
// (messages/) y medidas; se dibuja a tamaño real y se achica con --s. Cada
// pieza dice de donde sale: si el panel cambia, cambiarla aca tambien. Las
// originales no se usan directo porque leen la sesion y Supabase; Metricas si
// es la de verdad. Todo va dentro de un contenedor `inert`: es una imagen.

const ellipsis = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;
const initials = (name: string) => name.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
const lastFrom = (c: DemoChat) => c.messages.at(-1)?.from;
// Igual que en InboxList: le toca al equipo
const isWaiting = (c: DemoChat) => !c.resolved && !c.botActive && (lastFrom(c) === "client" || !c.mine);
const noop = () => {};

// Lo nuevo entra suave y lo que ya estaba se desliza a su lugar, en vez de
// saltar. Cada hijo animado lleva data-flip con su id.
function useSlide(ref: RefObject<HTMLElement | null>, scope: string, order: string, enabled: boolean) {
  const last = useRef<{ scope: string; tops: globalThis.Map<string, number> } | null>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const tops = new globalThis.Map<string, number>();
    const prev = last.current?.scope === scope ? last.current.tops : null;
    for (const el of root.querySelectorAll<HTMLElement>("[data-flip]")) {
      const id = el.dataset.flip!;
      tops.set(id, el.offsetTop);
      if (!enabled || !prev) continue;
      const before = prev.get(id);
      const easing = "cubic-bezier(.16, 1, .3, 1)";
      if (before === undefined) el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing });
      else if (before !== el.offsetTop) el.animate([{ transform: `translateY(${before - el.offsetTop}px)` }, { transform: "none" }], { duration: 420, easing });
    }
    last.current = { scope, tops };
  }, [ref, scope, order, enabled]);
}

interface DemoPanelProps {
  c: LandingContent;
  state: DemoState;
  animated: boolean;
}

export function DemoPanel({ c, state, animated }: DemoPanelProps) {
  const d = c.demo;
  const theme = useLandingTheme();
  const stage = useRef<HTMLDivElement>(null);
  const open = state.chats.find((x) => x.id === state.open)!;
  const unread = state.chats.filter((x) => x.unread > 0).length;
  // En el celular, igual que en el panel, el chat ocupa toda la pantalla
  const inChat = state.view === "inbox" && state.pane === "chat";

  useLayoutEffect(() => {
    const el = stage.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const fit = () => el.style.setProperty("--s", String(box.clientWidth / el.offsetWidth));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="lp-demo-screen">
      <div ref={stage} className="lp-demo-stage tf-app" data-theme={theme} inert aria-hidden="true">
        <Sidebar name={d.agency} user={d.user} view={state.view} unread={unread} />
        <div className="lp-demo-main">
          {!inChat && <MobileTop name={d.agency} user={d.user} />}
          {state.view === "metrics" ? (
            <Metrics c={c} scrolled={state.scrolled} />
          ) : (
            <div className="tf-conv" data-open={inChat ? "true" : undefined}>
              <div className="tf-conv-list"><InboxPane state={state} user={d.user} animated={animated} /></div>
              <div className="tf-conv-main">
                <div style={{ display: "flex", height: "100%" }}>
                  <div style={{ flex: 1, minWidth: 0 }}><ChatPane chat={open} state={state} animated={animated} /></div>
                  <LeadPanel chat={open} booking={state.booking} />
                </div>
              </div>
            </div>
          )}
          {!inChat && <MobileTabs view={state.view} unread={unread} />}
        </div>
        <Cursor stage={stage} target={state.cursor.target} clicks={state.cursor.clicks} animated={animated} />
      </div>
    </div>
  );
}

// components/layout/Sidebar.tsx
function Sidebar({ name, user, view, unread }: { name: string; user: string; view: DemoState["view"]; unread: number }) {
  const t = useTranslations("dashboard.sidebar");
  const tFeedback = useTranslations("dashboard.feedback");
  const sections: { label: string; items: [LucideIcon, string, { current?: boolean; badge?: number; demo?: string }?][] }[] = [
    {
      label: "sectionWork",
      items: [
        [MessageSquare, "conversationsClients", { current: view === "inbox", badge: unread }],
        [Handshake, "businessConversations"],
        [ChartNoAxesColumn, "leads"],
      ],
    },
    { label: "sectionBusiness", items: [[ChartColumn, "metrics", { current: view === "metrics", demo: "nav-metrics" }]] },
    { label: "sectionBot", items: [[BookOpen, "tours"], [FileText, "templates"]] },
    { label: "sectionAccount", items: [[Users, "agents"], [Settings, "settings"]] },
  ];
  return (
    <div className="tf-side tf-hide-sm" style={{ flex: "none", height: "100%", boxSizing: "border-box", overflow: "hidden" }}>
      <div className="tf-brand">
        <div className="tf-brand-logo">{orgInitials(name)}</div>
        <div style={{ minWidth: 0 }}><div className="tf-brand-name" style={ellipsis}>{name}</div></div>
      </div>
      {sections.map((section) => (
        <div key={section.label} className="tf-nav">
          <div className="tf-nav-label">{t(section.label)}</div>
          {section.items.map(([icon, key, item]) => (
            <div key={key} className="tf-nav-item" aria-current={item?.current ? "page" : undefined} data-demo={item?.demo}>
              <Icon icon={icon} />
              <span style={{ minWidth: 0, ...ellipsis }}>{t(key)}</span>
              {!!item?.badge && <Badge attention>{item.badge}</Badge>}
            </div>
          ))}
        </div>
      ))}
      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
        <div className="tf-nav" style={{ paddingBottom: 0 }}>
          <div className="tf-nav-item"><Icon icon={MessageCircle} />{tFeedback("button")}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, padding: 8, borderTop: "1px solid var(--border)" }}>
          <UserButton name={user} />
          <span className="lp-theme-to-light"><Button variant="ghost" size="sm" iconOnly icon={Sun} /></span>
          <span className="lp-theme-to-dark"><Button variant="ghost" size="sm" iconOnly icon={Moon} /></span>
          <Button variant="ghost" size="sm" iconOnly icon={Gift} />
          <Button variant="ghost" size="sm" iconOnly icon={Bell} />
        </div>
        <span className="tf-powered" style={{ marginTop: 0 }}>{t("poweredBy")}</span>
      </div>
    </div>
  );
}

function UserButton({ name }: { name: string }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div className="tf-nav-item" style={{ width: "100%", boxSizing: "border-box", padding: "0 4px" }}>
        <Avatar>{initials(name)}</Avatar>
        <span className="label tf-user-name" style={{ flex: 1, minWidth: 0, color: "var(--text-2)", ...ellipsis }}>{name}</span>
      </div>
    </div>
  );
}

// components/layout/MobileTopBar.tsx
function MobileTop({ name, user }: { name: string; user: string }) {
  return (
    <div className="tf-topbar tf-mobile-only">
      <span className="tf-brand-name" style={{ flex: 1, minWidth: 0, ...ellipsis }}>{name}</span>
      <Button variant="ghost" size="sm" iconOnly icon={Gift} />
      <Button variant="ghost" size="sm" iconOnly icon={Bell} />
      <div style={{ flex: "none", display: "flex" }}><UserButton name={user} /></div>
    </div>
  );
}

// components/layout/MobileNav.tsx
function MobileTabs({ view, unread }: { view: DemoState["view"]; unread: number }) {
  const t = useTranslations("dashboard.sidebar");
  const items: [LucideIcon, string, boolean?, number?][] = [
    [MessageSquare, "short.conversations", view === "inbox", unread],
    [ChartNoAxesColumn, "leads"],
    [ChartColumn, "metrics", view === "metrics"],
    [BookOpen, "short.tours"],
    [Ellipsis, "more"],
  ];
  return (
    <div className="tf-mobile-nav tf-mobile-only lp-demo-tabbar">
      {items.map(([icon, key, current, badge]) => (
        <div key={key} className="tf-mobile-tab" aria-current={current ? "page" : undefined}>
          <span style={{ position: "relative", display: "inline-flex" }}>
            <Icon icon={icon} />
            {!!badge && <Badge attention className="tf-mobile-badge">{badge}</Badge>}
          </span>
          <span style={ellipsis}>{t(key)}</span>
        </div>
      ))}
    </div>
  );
}

// components/conversations/InboxList.tsx
function InboxPane({ state, user, animated }: { state: DemoState; user: string; animated: boolean }) {
  const t = useTranslations("dashboard.inbox");
  const tStage = useTranslations("dashboard.leads.stages");
  const tChat = useTranslations("dashboard.chat");
  const locale = useLocale();
  const list = useRef<HTMLDivElement>(null);
  const toAnswer = state.chats.filter(isWaiting);
  const shown = state.tab === "toAnswer" ? toAnswer : state.chats;
  useSlide(list, state.tab, shown.map((x) => x.id).join(), animated);

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0, background: "var(--surface-1)" }}>
      <div style={{ padding: "24px 16px 12px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <span className="page-title">{t("title")}</span>
          {/* ChannelFilter.tsx */}
          <Button variant="ghost" size="sm" style={{ marginRight: -8 }}>
            {t("allChannels")}
            <Icon icon={ChevronDown} small />
          </Button>
        </div>
        <Segmented
          className="tf-seg--fill"
          label={t("filterLabel")}
          value={state.tab}
          onChange={noop}
          options={[
            { value: "toAnswer", label: toAnswer.length > 0 ? <><span data-demo="tab-toAnswer">{t("tabs.toAnswer")}</span> <Badge attention>{toAnswer.length}</Badge></> : <span data-demo="tab-toAnswer">{t("tabs.toAnswer")}</span> },
            { value: "mine", label: t("tabs.mineShort") },
            { value: "all", label: <span data-demo="tab-all">{t("tabs.all")}</span> },
          ] as { value: "toAnswer" | "mine" | "all"; label: ReactNode }[]}
        />
        <SearchInput label={t("searchLabel")} placeholder={t("search")} />
      </div>
      <div ref={list} style={{ position: "relative", padding: "0 8px 16px", display: "flex", flexDirection: "column", gap: 2, overflow: "hidden", flex: 1, minHeight: 0 }}>
        {shown.length === 0 && (
          <div style={{ padding: "48px 24px", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <p className="body" style={{ margin: 0, textAlign: "center", color: "var(--text-2)" }}>
              {t("emptyWithBot", { count: state.chats.filter((x) => x.botActive && !x.resolved).length })}
            </p>
            <Button variant="secondary" size="sm">{t("seeAll")}</Button>
          </div>
        )}
        {shown.map((x) => {
          const last = x.messages.at(-1);
          const unread = x.unread > 0;
          const asked = state.booking === "ask" && x.id === "sofia";
          // Solo Sofia espera: un momento de noche, 7 horas a la mañana siguiente
          const hours = state.morning && !last?.morning;
          return (
            <div key={x.id} data-flip={x.id} data-demo={`row-${x.id}`} className="tf-inbox-item" aria-current={x.id === state.open ? "true" : undefined} style={{ flex: "none" }}>
              <span style={{ position: "relative", flex: "none", alignSelf: "flex-start" }}>
                <Avatar size={36} style={{ fontSize: 12, ...(unread ? { background: "var(--accent)", color: "var(--on-accent)" } : {}) }}>{initials(x.name)}</Avatar>
                <span style={{ position: "absolute", right: -4, bottom: -2 }}><ChannelIcon channel={x.channel} /></span>
              </span>
              <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="item-title" style={{ flex: 1, color: "var(--text)", fontWeight: unread ? 600 : 500, ...ellipsis }}>
                    {x.name}
                    <CountryFlag phone={x.phone} />
                  </span>
                  <span className="caption" style={{ color: "var(--text-3)", flex: "none" }}>{x.old || hours ? t("yesterday") : last?.time}</span>
                  {unread && <Badge attention className="tf-badge--sm">{x.unread}</Badge>}
                </span>
                <span className="body" style={{ color: unread ? "var(--text)" : "var(--text-2)", ...ellipsis }}>{x.fields.tour ?? last?.text ?? x.preview}</span>
                <span className="tf-row" style={{ flexWrap: "nowrap" }}>
                  {isWaiting(x) && <Chip tone="neutral" icon={Clock} className={hours ? "tf-chip--wait-mid" : ""}>{hours ? t("h", { count: 7 }) : t("min", { count: 1 })}</Chip>}
                  {asked ? (
                    <StageChip stage="reservado">{tChat("booking.chip")}</StageChip>
                  ) : (
                    <StageChip stage={STAGE_KEY[x.stage]}>{x.amount ? `${tStage(x.stage)} - ${formatMoney(x.amount, "USD", locale)}` : tStage(x.stage)}</StageChip>
                  )}
                  {x.hot && <span style={{ display: "inline-flex", color: "var(--danger-text)" }}><Icon icon={Flame} small /></span>}
                  {x.resolved && <Chip tone="neutral">{t("resolved")}</Chip>}
                  {x.botActive && !x.resolved && <Chip tone="bot" icon={Bot}>{t("bot")}</Chip>}
                  {x.mine && <span style={{ marginLeft: "auto" }}><Avatar size={20} style={{ fontSize: 9 }}>{initials(user)}</Avatar></span>}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// components/chat/ChatWindow.tsx
function ChatPane({ chat, state, animated }: { chat: DemoChat; state: DemoState; animated: boolean }) {
  const t = useTranslations("dashboard.chat");
  const tb = useTranslations("dashboard.chat.booking");
  const tLeads = useTranslations("dashboard.leads");
  const list = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const mine = !!chat.mine;
  const firstToday = chat.messages.findIndex((m) => m.morning);
  const booking = chat.id === "sofia" ? state.booking : null;
  useSlide(list, chat.id, `${chat.messages.length}-${mine}-${chat.botActive}-${booking}-${state.morning}`, animated);

  // Baja hasta el ultimo mensaje, como ChatWindow: de una al abrir, suave despues
  const shownChat = useRef(chat.id);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: animated && shownChat.current === chat.id ? "smooth" : "auto" });
    shownChat.current = chat.id;
  }, [chat.id, chat.messages.length, booking, mine, state.morning, state.pane, animated]);

  // La caja crece con el texto, como en ChatInput
  useLayoutEffect(() => {
    const el = text.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [state.draft]);

  return (
    <div style={{ display: "flex", height: "100%", flexDirection: "column", background: "var(--surface-2)" }}>
      <div className="@container px-5 py-4 max-[820px]:px-3 max-[820px]:py-3" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 10, borderBottom: "1px solid var(--border)" }}>
        <Button variant="ghost" size="sm" iconOnly icon={ChevronLeft} className="tf-mobile-only" />
        <Avatar size={36} style={{ fontSize: 12 }}>{initials(chat.name)}</Avatar>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="tf-row" style={{ flexWrap: "nowrap", minWidth: 0 }}>
            <span className="item-title" style={ellipsis}>{chat.name}</span>
            <span className="hidden shrink-0 @xl:inline-flex"><ChannelIcon channel={chat.channel} variant="pill" /></span>
          </span>
          <span className="mono" style={{ color: "var(--text-3)", ...ellipsis }}>{chat.fields.tour ? `${chat.fields.tour} · ${chat.phone}` : chat.phone}</span>
        </div>
        <div className="tf-row tf-chat-actions @max-3xl:w-full" style={{ flexWrap: "nowrap", flex: "none", minWidth: 0 }}>
          <Button variant={mine ? "secondary" : "primary"} icon={mine ? Bot : Hand} className="tf-chat-take" data-demo="take">{t(mine ? "returnToBot" : "takeControl")}</Button>
          <AssignButton mine={mine} />
          <Button variant="secondary" icon={Check} className="tf-btn-collapse"><span className="tf-btn-label">{t("resolve")}</span></Button>
          {!booking && chat.stage !== "converted" && <Button variant="success" className="tf-chat-book">{tb("mark")}</Button>}
          <Button icon={IdCard} className="tf-btn-collapse tf-conv-wide-hide">
            <span className="tf-btn-label"><span className="tf-chip-dot" style={{ background: STAGE_COLOR[chat.stage] }} />{tLeads("fichaButton")}</span>
          </Button>
          <div style={{ marginLeft: "auto" }}><Button variant="ghost" iconOnly icon={Ellipsis} /></div>
        </div>
      </div>

      <div ref={list} className="tf-chat lp-demo-messages">
        <div data-flip="day" className="lp-demo-msg"><SystemMessage icon={Calendar}>{t(state.morning ? "yesterday" : "today")}</SystemMessage></div>
        {chat.messages.map((m, i) => (
          <div key={m.id} data-flip={m.id} className="lp-demo-msg">
            {i === firstToday && <SystemMessage icon={Calendar}>{t("today")}</SystemMessage>}
            <Message
              from={m.from}
              author={m.from === "bot" ? t("roleBot") : m.from === "agent" ? t("roleYou") : undefined}
              meta={<><span className="tf-num">{m.time}</span>{m.from === "agent" && <>·<Ticks label={t("delivery.read")} /></>}</>}
            >
              {m.text}
            </Message>
          </div>
        ))}
        <div data-flip={mine ? "sys-mine" : chat.botActive ? "sys-bot" : "sys-wait"} className="lp-demo-msg">
          <SystemMessage icon={mine ? Hand : chat.botActive ? Bot : CircleAlert} className={mine || chat.botActive ? undefined : "tf-sys--alert"}>
            {t(mine ? "agentBanner" : chat.botActive ? "botBanner" : "pendingBanner")}
          </SystemMessage>
        </div>
      </div>

      {/* BookingPrompt.tsx */}
      {booking && (
        <div className="tf-booking-wrap lp-fade">
          <Alert
            key={booking}
            icon={CircleDollarSign}
            className="tf-booking"
            title={tb(booking === "ask" ? "title" : "amount")}
            actions={
              booking === "ask" ? (
                <>
                  <Button variant="ghost">{tb("notYet")}</Button>
                  <Button variant="success" data-demo="book">{tb("mark")}</Button>
                </>
              ) : (
                <>
                  <input className="tf-panel-num" value="260" readOnly aria-label={tb("amount")} />
                  <select className="tf-panel-select" aria-label={tLeads("currency")}><option>USD</option></select>
                  <Button variant="success" data-demo="save">{tb("save")}</Button>
                </>
              )
            }
          >
            {booking === "ask" && tb("reasons.said_paid")}
          </Alert>
        </div>
      )}

      {/* ChatInput.tsx */}
      <div style={{ padding: "12px 20px 20px" }}>
        <div className="tf-input tf-composer">
          <Button variant="ghost" iconOnly icon={Paperclip} disabled={!mine} />
          <Button variant="ghost" iconOnly icon={Sticker} disabled={!mine} />
          <Button variant="ghost" iconOnly icon={Zap} disabled={!mine} />
          <textarea ref={text} data-demo="composer" className="tf-composer-text" rows={1} readOnly disabled={!mine} value={state.draft} placeholder={t(mine ? "typePlaceholderQuick" : "takeControlPlaceholder")} aria-label={t("messageLabel")} />
          <Button variant="primary" iconOnly icon={Send} disabled={!state.draft} data-demo="send" />
        </div>
      </div>
    </div>
  );
}

// components/chat/AssignMenu.tsx
function AssignButton({ mine }: { mine: boolean }) {
  const t = useTranslations("dashboard.chat.assign");
  return (
    <div className="relative">
      <span className="inline-flex h-8 max-w-[160px] items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 md:px-3 text-xs font-bold text-slate-600">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M19 8v6M22 11h-6" />
        </svg>
        <span className="hidden truncate @2xl:inline">{t(mine ? "you" : "title")}</span>
      </span>
    </div>
  );
}

// components/chat/MessageBubble.tsx (leido)
function Ticks({ label }: { label: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--info-text)" }}>
      <svg width="15" height="10" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 6.5l3.5 3.5L12 2" />
        <path d="M7 6.5l3.5 3.5L18 2" />
      </svg>
      {label}
    </span>
  );
}

// components/leads/ConversationLeadPanel.tsx
function LeadPanel({ chat, booking }: { chat: DemoChat; booking: DemoState["booking"] }) {
  const t = useTranslations("dashboard.leads");
  const tp = useTranslations("dashboard.leads.panel");
  const tTemp = useTranslations("dashboard.leads.temperature");
  const locale = useLocale();
  const f = chat.fields;
  const [price, people] = chat.perPerson ?? [];
  // La llave hace que cada dato aparezca cuando la IA lo averigua
  const value = (v: string | undefined, missing: string, className = "tf-inline-edit") =>
    v ? <span key={v} className={`${className} lp-fade`}>{v}</span> : <span className="tf-link-missing">{missing}</span>;
  const rows = (items: [LucideIcon, string, string | undefined][]) =>
    items.map(([icon, key, v]) => (
      <Fragment key={key}>
        <dt><Icon icon={icon} small />{tp(`labels.${key}`)}</dt>
        <dd className={v ? undefined : "tf-missing"} style={{ minWidth: 0 }}>{value(v, tp(`missing.${key}`))}</dd>
      </Fragment>
    ));
  const clamped = { display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" } as CSSProperties;

  return (
    <div className="tf-panel tf-conv-panel" style={{ overflow: "hidden" }}>
      <div className="tf-panel-head">
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <span className="section-title" style={ellipsis}>{chat.name}</span>
          <span className="caption tf-num" style={{ color: "var(--text-3)", marginTop: -4 }}>
            <CountryFlag phone={chat.phone} withName /> · {formatPhone(chat.phone)}
          </span>
          <div className="tf-row">
            <span className={`tf-chip tf-chip--${STAGE_KEY[chat.stage]}`}>
              <span className="tf-chip-dot" />
              {t(`stages.${chat.stage}`)}
              <Icon icon={ChevronDown} small />
            </span>
            {chat.stage !== "converted" && <TempChip temp={chat.hot ? "caliente" : "tibio"}>{tTemp(chat.hot ? "hot" : "warm")}</TempChip>}
          </div>
        </div>
        <Button variant="ghost" iconOnly icon={Copy} />
      </div>

      <div className="tf-panel-sec">
        <div className="tf-panel-sec-title">
          <span>{tp("whatsHappening")}</span>
          <Button variant="ghost" size="sm" icon={Sparkles} style={{ letterSpacing: "normal", textTransform: "none" }}>{t("refresh")}</Button>
        </div>
        <div className="tf-ai"><span style={clamped}>{value(f.summary, tp("addSummary"), "")}</span></div>
        <div className="tf-next">
          <Icon icon={ArrowRight} small />
          <span style={{ flex: 1, minWidth: 0 }}>
            <b style={{ fontWeight: 500 }}>{tp("nextStep")}</b>{" "}
            <span className="tf-next-text" style={{ display: "block" }}>{value(f.next, tp("addNextStep"))}</span>
          </span>
        </div>
      </div>

      <div className="tf-panel-sec">
        <div className="tf-panel-sec-title">{tp("customer")}</div>
        <dl className="tf-dl">{rows([[User, "full_name", f.name], [Mail, "email", undefined], [Globe, "country", f.country]])}</dl>
      </div>

      <div className="tf-panel-sec">
        <div className="tf-panel-sec-title">{tp("trip")}</div>
        <dl className="tf-dl">
          {rows([
            [Map, "tour_interest", f.tour],
            [Calendar, "travel_date", f.date],
            [Clock, "travel_time", undefined],
            [Users, "group_size", f.group],
            [MapPin, "pickup", f.pickup],
            [Languages, "language", f.language],
            [Banknote, "quote", f.quoted],
          ])}
          {price && people && (
            <>
              <dt>{tp("quoteTotal")}</dt>
              <dd>
                <span className="tf-amount">{formatMoney(price * people, "USD", locale)}</span>
                <span className="caption tf-num" style={{ marginLeft: 6, color: "var(--text-3)" }}>{formatMoney(price, "USD", locale)} × {people}</span>
              </dd>
            </>
          )}
          {rows([[HeartHandshake, "needs", undefined]])}
        </dl>
      </div>

      <div className="tf-panel-sec">
        {chat.stage === "converted" && (
          <div className="tf-row" style={{ justifyContent: "space-between", flexWrap: "nowrap", minHeight: 36 }}>
            <span className="body" style={{ color: "var(--text-2)" }}>{tp("amount")}</span>
            {chat.amount && !booking ? <span className="tf-amount">{formatMoney(chat.amount, "USD", locale)}</span> : <Button variant="success" size="sm">{tp("addAmount")}</Button>}
          </div>
        )}
        <span className="caption" style={{ color: "var(--text-3)", textAlign: "center" }}>
          {t("updated", { when: new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" }).format(-1, "minute") })}
        </span>
      </div>
    </div>
  );
}

// Un mes de una agencia inventada. Los totales cierran entre si (92 consultas,
// 19 reservas, $5080). Cada paso del embudo suma los que siguieron: 92 > 64 > 46 > 19.
const metricsOf = (c: LandingContent): BusinessData => {
  const tours = c.demo.texts.tours;
  return {
    sales: { count: 19, amount: { USD: 5080 } },
    sales_prev: { count: 16, amount: { USD: 4310 } },
    leads: 92,
    leads_prev: 82,
    funnel: { new: 21, contacted: 18, qualified: 27, converted: 19, lost: 7 },
    top_tours: [
      { name: tours.volcano, leads: 34, sales: 8 },
      { name: tours.bridges, leads: 26, sales: 6 },
      { name: tours.waterfall, leads: 19, sales: 3 },
      { name: tours.nightWalk, leads: 13, sales: 2 },
    ],
    waiting_count: 0,
    waiting: [],
  };
};
const TEAM: TeamMetrics = { members: [], team: { response_minutes: 6, response_samples: 46, long_waits: 2, handoffs: 46, handoffs_unanswered: 0 } };
const COUNTRIES = [
  { country: "US", leads: 24, sales: 5 },
  { country: "MX", leads: 16, sales: 4 },
  { country: "ES", leads: 13, sales: 3 },
  { country: "CR", leads: 10, sales: 2 },
  { country: "CA", leads: 8, sales: 1 },
];
const CHANNELS = [
  { channel: "whatsapp" as const, leads: 71, sales: 15, amount: { USD: 4020 } },
  { channel: "web" as const, leads: 21, sales: 4, amount: { USD: 1060 } },
];

// app/(dashboard)/metrics/page.tsx, pestaña Negocio
function Metrics({ c, scrolled }: { c: LandingContent; scrolled: boolean }) {
  const t = useTranslations("dashboard.metrics");
  return (
    <div className="lp-demo-metrics lp-fade">
      <div className="tf-page" data-scrolled={scrolled || undefined}>
        <PageHeader
          title={t("title")}
          description={t("subtitle")}
          actions={
            <>
              <SelectField label={t("periodLabel")} hideLabel style={{ width: 200 }}><option>{t("period.30d")}</option></SelectField>
              <Button icon={Download} disabled>{t("export")}</Button>
            </>
          }
        />
        <Tabs label={t("title")} value="business" items={(["business", "team", "bot"] as const).map((key) => ({ key, label: t(`tabs.${key}`) }))} />
        <div className="tf-page-body">
          <BusinessMetrics data={metricsOf(c)} team={TEAM} linkConversations={false} v2 countries={COUNTRIES} channels={CHANNELS} />
        </div>
      </div>
    </div>
  );
}

// Cursor falso: viaja hasta el elemento marcado con data-demo y hace clic.
function Cursor({ stage, target, clicks, animated }: { stage: RefObject<HTMLDivElement | null>; target: string | null; clicks: number; animated: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const clicked = useRef(clicks);

  useLayoutEffect(() => {
    const el = ref.current;
    const box = stage.current?.getBoundingClientRect();
    const to = target ? stage.current?.querySelector(`[data-demo="${target}"]`)?.getBoundingClientRect() : null;
    if (!el || !box) return;
    // Sin lugar a donde ir (o escondido en el celular) el cursor no se ve
    const visible = animated && !!to && to.width > 0;
    // El panel se dibuja a su tamaño real y se achica: las medidas de pantalla
    // se vuelven a pasar a las del panel
    const scale = box.width / stage.current!.offsetWidth || 1;
    el.style.opacity = visible ? "1" : "0";
    if (!visible) return;
    // En filas y en la caja de texto apunta cerca del principio, no al centro
    const x = (to.left - box.left) / scale + Math.min(to.width / scale / 2, 120);
    el.style.transform = `translate(${x}px, ${(to.top - box.top + to.height / 2) / scale}px)`;
  }, [stage, target, animated]);

  useEffect(() => {
    // Al volver a empezar el contador cambia de a varios: eso no es un clic
    const isClick = clicks === clicked.current + 1;
    clicked.current = clicks;
    if (!animated || !isClick) return;
    ring.current?.animate([{ opacity: 0.5, transform: "scale(.3)" }, { opacity: 0, transform: "scale(1.5)" }], { duration: 450, easing: "ease-out" });
    ref.current?.querySelector("svg")?.animate([{ transform: "scale(1)" }, { transform: "scale(.82)" }, { transform: "scale(1)" }], { duration: 260 });
  }, [clicks, animated]);

  return (
    <div ref={ref} className="lp-demo-cursor">
      <span ref={ring} />
      <svg width="20" height="22" viewBox="0 0 20 22"><path d="M2 1.5v16.2l4.3-4 2.9 6.6 3.1-1.4-2.9-6.4h6L2 1.5Z" fill="#111" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
    </div>
  );
}
