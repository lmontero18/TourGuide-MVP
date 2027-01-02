"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Banknote,
  BookOpen,
  Bot,
  Calendar,
  CalendarCheck,
  ChartColumn,
  ChartNoAxesColumn,
  CheckCheck,
  CircleAlert,
  CircleDollarSign,
  Clock,
  FileText,
  Flame,
  Hand,
  Inbox,
  Map,
  MapPin,
  MessageSquare,
  Paperclip,
  Pause,
  Play,
  Send,
  Settings,
  Target,
  Users,
} from "lucide-react";
import ChannelIcon from "@/components/conversations/ChannelIcon";
import MetricCard from "@/components/metrics/MetricCard";
import SalesFunnel from "@/components/metrics/SalesFunnel";
import TourDemand from "@/components/metrics/TourDemand";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  ButtonPreview,
  Card,
  Chip,
  DataList,
  Icon,
  Message,
  NavGroup,
  NavItem,
  NavLabel,
  PanelSection,
  Powered,
  SearchPreview,
  Segmented,
  SidebarBrand,
  StageChip,
  SystemMessage,
  TempChip,
  type StageKey,
} from "@/components/ui/tourfy";
import type { LandingContent } from "@/lib/landing/content";
import {
  DEMO_CHAPTERS,
  buildDemoSteps,
  demoChapterRange,
  demoStateAt,
  type DemoChapter,
  type DemoChat,
  type DemoStage,
  type DemoState,
} from "@/lib/landing/demoScript";
import { countryFlag, phoneCountry } from "@/lib/phone/country";
import type { BusinessMetrics } from "@/types";
import "@/styles/tourfy/app.css";

// Demo del producto en el hero: el panel de verdad (mismos componentes, estilos
// y textos) moviendose solo, con datos inventados. El guion esta en
// lib/landing/demoScript.ts. Lo de adentro es una imagen animada: no recibe
// foco ni lo leen los lectores de pantalla; solo las pestañas y la pausa.

const CHAPTER_ICON = { bot: Bot, inbox: Inbox, booked: CalendarCheck, metrics: ChartColumn } as const;
const STAGE: Record<DemoStage, StageKey> = { new: "nuevo", contacted: "cotizando", qualified: "listo", converted: "reservado" };
const ellipsis = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;
const initials = (name: string) => name.split(" ").map((n) => n[0]).join("").slice(0, 2);
const isWaiting = (c: DemoChat) => !c.botActive && !c.mine;
const noop = () => {};

const REDUCED = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(REDUCED);
      mq.addEventListener("change", notify);
      return () => mq.removeEventListener("change", notify);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

// Solo corre mientras se ve: no gasta nada fuera de pantalla.
function useInView(ref: RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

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

export function HeroDemo({ c }: { c: LandingContent }) {
  const d = c.demo;
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root);
  const steps = useMemo(() => buildDemoSteps(d.texts), [d.texts]);
  const [index, setIndex] = useState(0);
  // null: nadie toco el boton. Con "reducir movimiento" arranca en pausa.
  const [paused, setPaused] = useState<boolean | null>(null);
  const stopped = paused ?? reduced;
  const playing = inView && !stopped;
  const state = useMemo(() => {
    // Sin movimiento y sin tocar nada: la primera parte ya terminada, no la bandeja casi vacia
    const still = reduced && paused === null && index === 0;
    return demoStateAt(steps, still ? demoChapterRange(steps, "bot", d.texts).last : index, d.texts);
  }, [steps, index, d.texts, reduced, paused]);

  useEffect(() => {
    if (!playing) return;
    const next = (index + 1) % steps.length;
    const wait = next === 0 ? 400 : steps[next].at - steps[index].at;
    const timer = setTimeout(() => setIndex(next), wait);
    return () => clearTimeout(timer);
  }, [playing, index, steps]);

  const jump = (chapter: DemoChapter) => {
    const { first, last } = demoChapterRange(steps, chapter, d.texts);
    // En pausa se muestra como termina esa parte; si no, se ve desde el principio
    setIndex(stopped ? last : first);
  };

  return (
    <div ref={root} className="lp-demo lp-mockin">
      <div className="lp-demo-frame">
        <div className="lp-demo-window">
          <div className="lp-demo-bar">
            <Segmented
              className="lp-demo-tabs"
              label={d.tabsLabel}
              value={state.chapter}
              onChange={jump}
              options={DEMO_CHAPTERS.map((value) => ({ value, label: d.chapters[value].tab, icon: CHAPTER_ICON[value] }))}
            />
            <Button variant="ghost" size="sm" iconOnly icon={stopped ? Play : Pause} className="lp-demo-pause" aria-label={stopped ? d.play : d.pause} onClick={() => setPaused(!stopped)} />
          </div>
          <p className="tf-sr">{d.label}</p>
          <Stage c={c} state={state} animated={!reduced} />
        </div>
      </div>
      <p className="lp-demo-caption">
        <span key={state.chapter} className="lp-fade">
          {d.chapters[state.chapter].caption}
        </span>
        <span className="caption" style={{ color: "var(--text-3)" }}>{d.sample}</span>
      </p>
    </div>
  );
}

function Stage({ c, state, animated }: { c: LandingContent; state: DemoState; animated: boolean }) {
  const d = c.demo;
  const t = useTranslations("dashboard.sidebar");
  const stage = useRef<HTMLDivElement>(null);
  const waiting = state.chats.filter((x) => x.unread > 0).length;
  const open = state.chats.find((x) => x.id === state.open)!;

  return (
    <div ref={stage} className="lp-demo-stage" data-pane={state.pane} inert aria-hidden="true">
      <div className="lp-demo-side">
        <SidebarBrand logo={d.agency.initials} name={d.agency.name} city={d.agency.city} style={{ padding: 4 }} />
        <NavGroup>
          <NavLabel>{t("sectionWork")}</NavLabel>
          <NavItem icon={MessageSquare} current={state.view === "inbox"} badge={waiting > 0 ? <Badge attention>{waiting}</Badge> : undefined}>
            <span style={ellipsis}>{t("conversations")}</span>
          </NavItem>
          <NavItem icon={ChartNoAxesColumn}>{t("leads")}</NavItem>
          <NavLabel>{t("sectionBusiness")}</NavLabel>
          <div data-demo="nav-metrics">
            <NavItem icon={ChartColumn} current={state.view === "metrics"}>{t("metrics")}</NavItem>
          </div>
          <NavLabel>{t("sectionBot")}</NavLabel>
          <NavItem icon={BookOpen}>{t("tours")}</NavItem>
          <NavItem icon={FileText}>{t("templates")}</NavItem>
          <NavLabel>{t("sectionAccount")}</NavLabel>
          <NavItem icon={Users}>{t("agents")}</NavItem>
          <NavItem icon={Settings}>{t("settings")}</NavItem>
        </NavGroup>
        <div className="lp-demo-user">
          <span className="tf-row" style={{ gap: 8, flexWrap: "nowrap" }}>
            <Avatar>{initials(d.user)}</Avatar>
            <span className="label" style={ellipsis}>{d.user}</span>
          </span>
          <Powered style={{ marginTop: 0 }}>{t("poweredBy")}</Powered>
        </div>
      </div>

      {state.view === "metrics" ? (
        <Metrics c={c} />
      ) : (
        <>
          <InboxPane state={state} animated={animated} />
          <ChatPane chat={open} state={state} agent={d.user} animated={animated} />
          <LeadPane chat={open} c={c} />
        </>
      )}
      <Cursor stage={stage} target={state.cursor.target} clicks={state.cursor.clicks} animated={animated} />
    </div>
  );
}

function InboxPane({ state, animated }: { state: DemoState; animated: boolean }) {
  const t = useTranslations("dashboard.inbox");
  const tStage = useTranslations("dashboard.leads.stages");
  const list = useRef<HTMLDivElement>(null);
  const toAnswer = state.chats.filter(isWaiting);
  const shown = state.tab === "toAnswer" ? toAnswer : state.chats;
  useSlide(list, state.tab, shown.map((x) => x.id).join(), animated);

  return (
    <div className="lp-demo-inbox">
      <div style={{ padding: "16px 12px 10px", display: "flex", flexDirection: "column", gap: 10 }}>
        <span className="page-title" style={{ fontSize: 20, lineHeight: "28px" }}>{t("title")}</span>
        <Segmented
          className="tf-seg--fill lp-demo-filter"
          label={t("filterLabel")}
          value={state.tab}
          onChange={noop}
          options={[
            { value: "toAnswer", label: <span data-demo="tab-toAnswer" className="tf-row" style={{ gap: 6, flexWrap: "nowrap" }}>{t("tabs.toAnswer")}{toAnswer.length > 0 && <Badge attention>{toAnswer.length}</Badge>}</span> },
            { value: "mine", label: t("tabs.mineShort") },
            { value: "all", label: <span data-demo="tab-all">{t("tabs.all")}</span> },
          ] as { value: "toAnswer" | "mine" | "all"; label: ReactNode }[]}
        />
        <SearchPreview placeholder={t("search")} />
      </div>
      <div ref={list} className="lp-demo-list">
        {shown.length === 0 && (
          <p className="body" style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-2)" }}>
            {t("emptyWithBot", { count: state.chats.filter((x) => x.botActive).length })}
          </p>
        )}
        {shown.map((x) => {
          const last = x.messages.at(-1);
          const unread = x.unread > 0;
          const iso = phoneCountry(x.phone);
          return (
            <div key={x.id} data-flip={x.id} data-demo={`row-${x.id}`} className="tf-inbox-item" aria-current={x.id === state.open ? "true" : undefined}>
              <span style={{ position: "relative", flex: "none", alignSelf: "flex-start" }}>
                <Avatar size={36} style={{ fontSize: 12, ...(unread ? { background: "var(--accent)", color: "var(--on-accent)" } : {}) }}>{initials(x.name)}</Avatar>
                <span style={{ position: "absolute", right: -4, bottom: -2 }}><ChannelIcon channel={x.channel} /></span>
              </span>
              <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="item-title" style={{ flex: 1, fontWeight: unread ? 600 : 500, ...ellipsis }}>
                    {x.name}
                    {iso && <span style={{ marginLeft: 6, fontWeight: 400 }}>{countryFlag(iso)}</span>}
                  </span>
                  <span className="caption" style={{ color: "var(--text-3)", flex: "none" }}>
                    {x.old || (state.morning && !last?.morning) ? t("yesterday") : last?.time}
                  </span>
                  {unread && <Badge attention className="tf-badge--sm">{x.unread}</Badge>}
                </span>
                <span className="body" style={{ color: unread ? "var(--text)" : "var(--text-2)", ...ellipsis }}>
                  {x.typing ? <Dots /> : last?.text ?? x.preview}
                </span>
                <span className="tf-row" style={{ flexWrap: "nowrap" }}>
                  {isWaiting(x) && state.morning && <Chip tone="neutral" icon={Clock} className="tf-chip--wait-mid">{t("h", { count: 7 })}</Chip>}
                  <StageChip stage={STAGE[x.stage]}>{x.amount ? `${tStage(x.stage)} - $${x.amount}` : tStage(x.stage)}</StageChip>
                  {x.hot && <span style={{ display: "inline-flex", color: "var(--danger-text)" }}><Icon icon={Flame} small /></span>}
                  {x.botActive && <Chip tone="bot" icon={Bot}>{t("bot")}</Chip>}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const Dots = () => <span className="lp-demo-dots"><i /><i /><i /></span>;

function ChatPane({ chat, state, agent, animated }: { chat: DemoChat; state: DemoState; agent: string; animated: boolean }) {
  const t = useTranslations("dashboard.chat");
  const tb = useTranslations("dashboard.chat.booking");
  const list = useRef<HTMLDivElement>(null);
  const mine = !!chat.mine;
  const firstToday = chat.messages.findIndex((m) => m.morning);
  const booking = chat.id === "sofia" ? state.booking : null;
  useSlide(list, chat.id, `${chat.messages.length}-${chat.typing}-${mine}-${chat.botActive}-${booking}-${state.morning}`, animated);

  return (
    <div className="lp-demo-chat">
      <div className="lp-demo-chat-head">
        <Avatar size={36} style={{ fontSize: 12 }}>{initials(chat.name)}</Avatar>
        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="item-title" style={ellipsis}>{chat.name}</span>
          <span className="mono" style={{ color: "var(--text-3)", ...ellipsis }}>{chat.phone}</span>
        </span>
        <span data-demo="take" style={{ display: "inline-flex" }}>
          {mine ? (
            <ButtonPreview variant="secondary" icon={Bot}>{t("returnToBot")}</ButtonPreview>
          ) : (
            <ButtonPreview variant="primary" icon={Hand}>{t("takeControl")}</ButtonPreview>
          )}
        </span>
      </div>

      <div ref={list} className="tf-chat lp-demo-messages">
        <div data-flip="day" className="lp-demo-sys"><SystemMessage icon={Calendar}>{t(state.morning ? "yesterday" : "today")}</SystemMessage></div>
        {chat.messages.map((m, i) => (
          <div key={m.id} data-flip={m.id} className="lp-demo-msg">
            {i === firstToday && <SystemMessage icon={Calendar}>{t("today")}</SystemMessage>}
            <Message
              from={m.from}
              author={m.from === "bot" ? t("roleBot") : m.from === "agent" ? agent : undefined}
              meta={<>{m.time}{m.from !== "client" && <Icon icon={CheckCheck} small />}</>}
            >
              {m.text}
            </Message>
          </div>
        ))}
        {chat.typing && (
          <div data-flip="typing" className="lp-demo-msg">
            <Message from="bot" author={t("roleBot")}><Dots /></Message>
          </div>
        )}
        {(!chat.botActive || mine) && (
          <div data-flip={mine ? "sys-mine" : "sys-wait"} className="lp-demo-sys">
            <SystemMessage icon={mine ? Hand : CircleAlert} className={mine ? undefined : "tf-sys--alert"}>{t(mine ? "agentBanner" : "pendingBanner")}</SystemMessage>
          </div>
        )}
      </div>

      {booking && (
        <div className="tf-booking-wrap lp-demo-booking">
          <Alert
            key={booking}
            icon={CircleDollarSign}
            className="tf-booking"
            title={tb(booking === "ask" ? "title" : "amount")}
            actions={
              booking === "ask" ? (
                <>
                  <ButtonPreview variant="ghost">{tb("notYet")}</ButtonPreview>
                  <span data-demo="book" style={{ display: "inline-flex" }}><ButtonPreview variant="success">{tb("mark")}</ButtonPreview></span>
                </>
              ) : (
                <>
                  <span className="tf-input tf-num" style={{ width: 72 }}>260</span>
                  <span className="caption" style={{ color: "var(--text-2)" }}>USD</span>
                  <span data-demo="save" style={{ display: "inline-flex" }}><ButtonPreview variant="success">{tb("save")}</ButtonPreview></span>
                </>
              )
            }
          >
            {booking === "ask" ? tb("reasons.said_paid") : undefined}
          </Alert>
        </div>
      )}

      <div style={{ padding: "12px 16px 16px" }}>
        <div className={`tf-input tf-composer${mine ? "" : " is-disabled"}`}>
          <span className="lp-demo-clip"><Icon icon={Paperclip} /></span>
          <span data-demo="composer" className="lp-demo-draft" style={{ color: state.draft ? "var(--text)" : "var(--text-3)" }}>
            {state.draft ? <>{state.draft}<i className="lp-demo-caret" /></> : t(mine ? "typePlaceholder" : "takeControlPlaceholder")}
          </span>
          <span data-demo="send" style={{ display: "inline-flex", opacity: state.draft ? 1 : 0.4 }}>
            <ButtonPreview variant="primary" iconOnly icon={Send} />
          </span>
        </div>
      </div>
    </div>
  );
}

function LeadPane({ chat, c }: { chat: DemoChat; c: LandingContent }) {
  const p = c.demo.panel;
  const tStage = useTranslations("dashboard.leads.stages");
  const f = chat.fields;
  // La llave hace que cada dato aparezca cuando el bot lo averigua
  const value = (v?: string) => (v ? <span key={v} className="lp-fade">{v}</span> : undefined);
  return (
    <div className="lp-demo-lead">
      <div className="tf-panel-head">
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <span className="section-title">{chat.name}</span>
          <span className="tf-row" style={{ gap: 6 }}>
            <StageChip stage={STAGE[chat.stage]} withChevron>{tStage(chat.stage)}</StageChip>
            {chat.hot && <TempChip temp="caliente">{p.hot}</TempChip>}
          </span>
        </div>
      </div>
      <PanelSection title={p.tripTitle}>
        <DataList
          style={{ gridTemplateColumns: "92px 1fr" }}
          items={[
            { icon: Map, label: p.tour, value: value(f.tour), missing: p.missing },
            { icon: Calendar, label: p.date, value: value(f.date), missing: p.missing },
            { icon: Users, label: p.group, value: value(f.group), missing: p.missing },
            { icon: MapPin, label: p.pickup, value: value(f.pickup), missing: p.missing },
            { icon: CircleDollarSign, label: p.quoted, value: value(f.quoted), missing: p.missing, numeric: true },
          ]}
        />
      </PanelSection>
    </div>
  );
}

function Metrics({ c }: { c: LandingContent }) {
  const t = useTranslations("dashboard.metrics");
  const tb = useTranslations("dashboard.metrics.business");
  const locale = useLocale();
  const tours = c.demo.texts.tours;
  const money = (n: number) => `$${n.toLocaleString(locale === "en" ? "en-US" : "es-CR").replace(/\s/g, ".")}`;
  // Cada paso del embudo cuenta a los que siguieron: 92 > 64 > 46 > 19
  const data = { leads: 92, funnel: { new: 21, contacted: 18, qualified: 27, converted: 19, lost: 7 } } as unknown as BusinessMetrics;
  return (
    <div className="lp-demo-metrics lp-fade">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span className="page-title">{t("title")}</span>
        <span className="tf-input caption" style={{ width: "auto", flex: "none", color: "var(--text-2)" }}>{t("period.30d")}</span>
      </div>
      <div className="lp-demo-kpis">
        <MetricCard primary icon={Banknote} label={tb("kpi.sold")} value={money(5080)} change="18%" positive foot={tb("kpi.before", { value: money(4310) })} />
        <MetricCard icon={CalendarCheck} label={tb("kpi.bookings")} value={19} change="19%" positive foot={tb("kpi.before", { value: 16 })} />
        <MetricCard icon={MessageSquare} label={tb("kpi.leads")} value={92} change="12%" positive foot={tb("kpi.before", { value: 82 })} />
        <MetricCard icon={Target} label={tb("kpi.conversion")} value="21%" foot={tb("kpi.conversionNote", { sales: 19, leads: 92 })} />
      </div>
      <div className="lp-demo-charts">
        <Card title={tb("funnel.title")}><SalesFunnel data={data} /></Card>
        <Card title={tb("tours.title")} className="lp-demo-tours">
          <TourDemand
            tours={[
              { name: tours.volcano, leads: 34, sales: 8 },
              { name: tours.bridges, leads: 26, sales: 6 },
              { name: tours.waterfall, leads: 19, sales: 3 },
              { name: tours.nightWalk, leads: 13, sales: 2 },
            ]}
          />
        </Card>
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
    el.style.opacity = visible ? "1" : "0";
    if (!visible) return;
    // En filas y en la caja de texto apunta cerca del principio, no al centro
    const x = to.left - box.left + Math.min(to.width / 2, 120);
    el.style.transform = `translate(${x}px, ${to.top - box.top + to.height / 2}px)`;
  }, [stage, target, animated]);

  useEffect(() => {
    // Al saltar de parte el contador cambia de a varios: eso no es un clic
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
