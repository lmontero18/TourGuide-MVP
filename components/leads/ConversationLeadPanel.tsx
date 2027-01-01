"use client";

import { Fragment, useCallback, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useContactLeads, type ConversationLead, type LeadPatch, type LeadWithContact } from "@/hooks/useLeads";
import type { LeadField, LeadStatus } from "@/types";
import { FICHA_FIELDS, STAGES, STAGE_COLOR, STAGE_KEY, TEMPERATURE, TEMP_KEY, formatMoney, isCurrentLead, showsTemperature, timeAgo } from "./leadMeta";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Banknote, Calendar, Check, ChevronDown, Clock, Copy, Globe, HeartHandshake, Languages, Mail, MapPin, Map as MapIcon, MessageSquare, Phone, Sparkles, User, Users, X } from "lucide-react";
import { Alert, Button, ButtonLink, Icon, StageChip, TempChip } from "@/components/ui/tourfy";
import { useDismiss } from "@/hooks/useDismiss";
import { formatPhone } from "@/lib/utils";
import { phoneCountry } from "@/lib/phone/country";
import { WEB_CHANNEL } from "@/lib/webchat/config";
import ChannelIcon from "@/components/conversations/ChannelIcon";
import CountryFlag from "@/components/conversations/CountryFlag";
import { formatQuote, groupCount, parseQuote, suggestAmount, type SuggestedAmount } from "@/lib/leads/quoteAmount";
import { cleanText } from "@/lib/leads/emptyValue";
import { useAuth } from "@/hooks/useAuth";
import { hasFeature, hasProFeature } from "@/lib/features";
import { ProLockFor } from "@/components/plans/ProGate";
import LeadBookings from "@/components/bookings/LeadBookings";
import { useCelebrateSale } from "@/hooks/useCelebrateSale";

interface ConversationLeadPanelProps extends ConversationLead {
  contactName: string | null;
  contactPhone: string;
  // Ultimo mensaje de la conversacion: si llego despues de cerrar la
  // oportunidad, la ficha avisa que es de antes.
  lastMessageIso: string | null;
}

const CURRENCIES = ["USD", "NIO", "CRC", "MXN", "PEN", "COP", "GTQ", "EUR"];
// El proximo paso va en su propia seccion, no entre los datos del viaje.
// Orden del diseño: tour, fecha, grupo, recogida, idioma, cotizado (+ necesidades).
const PANEL_ORDER: LeadField[] = ["tour_interest", "travel_date", "group_size", "pickup", "language", "quote", "needs"];
const TRIP_FIELDS = PANEL_ORDER.filter((f) => (FICHA_FIELDS as LeadField[]).includes(f));
// Ficha simple de Starter (CODE-203): el nombre y el telefono van arriba.
// Datos para reservar (flag leadContact): van en su propia seccion.
const CONTACT_FIELDS: LeadField[] = ["full_name", "email", "country"];
// Chat web: es lo unico que hay para contactarlo.
const WEB_CONTACT_FIELDS: LeadField[] = ["full_name", "email", "phone", "country"];
const SIMPLE_FIELDS = TRIP_FIELDS.filter((f) => f === "tour_interest" || f === "travel_date" || f === "group_size");

function fieldValue(lead: LeadWithContact, key: LeadField): string {
  if (key === "tour_interest") return cleanText(lead.tour_interest) ?? "";
  if (key === "summary") return cleanText(lead.summary) ?? "";
  if (key === "next_step") return cleanText(lead.next_step) ?? "";
  return cleanText(lead.metadata?.[key]) ?? "";
}

// Icono de cada dato del viaje (tf-dl del diseño).
const FIELD_ICON: Partial<Record<LeadField, LucideIcon>> = {
  tour_interest: MapIcon,
  travel_date: Calendar,
  group_size: Users,
  pickup: MapPin,
  language: Languages,
  quote: Banknote,
  needs: HeartHandshake,
  travel_time: Clock,
  full_name: User,
  email: Mail,
  country: Globe,
  phone: Phone,
};

// Texto que se lee como texto y se edita con un clic. Al guardarlo queda
// bloqueado y la IA ya no lo pisa (igual que en LeadFicha).
function InlineText({
  value,
  multiline,
  clamp,
  className = "",
  onSave,
  emptyLabel,
  label,
}: {
  value: string;
  multiline?: boolean;
  clamp?: boolean;
  className?: string;
  onSave: (value: string | null) => void;
  /** Texto del link cuando falta el dato ("Falta fecha") */
  emptyLabel?: string;
  /** Nombre del campo, para el input al editar */
  label?: string;
}) {
  const t = useTranslations("dashboard.leads.panel");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [expanded, setExpanded] = useState(false);
  // "Ver más" solo si el texto de verdad no cabe en 3 lineas (se mide, no se
  // cuentan letras: depende del ancho del panel).
  const textRef = useRef<HTMLButtonElement>(null);
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!clamp || expanded || !el) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [clamp, expanded, value, editing]);
  const save = () => {
    setEditing(false);
    if (draft.trim() !== value.trim()) onSave(draft.trim() || null);
  };

  if (editing) {
    return (
      <div className={multiline ? "tf-input tf-input--area tf-inline-input" : "tf-input tf-inline-input"}>
        {multiline ? (
          <textarea
            autoFocus
            rows={2}
            aria-label={label}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
            style={{ width: "100%", whiteSpace: "pre-wrap" }}
          />
        ) : (
          <input
            autoFocus
            aria-label={label}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") setEditing(false);
            }}
          />
        )}
      </div>
    );
  }

  const long = clamp && (overflows || expanded);
  if (!value) {
    return (
      <span className="tf-missing" style={{ display: "contents" }}>
        <button type="button" className="tf-link-missing" onClick={() => { setDraft(""); setEditing(true); }}>
          {emptyLabel ?? t("add")}
        </button>
      </span>
    );
  }
  return (
    <div className={className}>
      <button
        ref={textRef}
        type="button"
        onClick={() => { setDraft(value); setEditing(true); }}
        title={t("clickToEdit")}
        className={`tf-inline-edit ${clamp && !expanded ? "is-clamped" : ""}`}
      >
        {value}
      </button>
      {long && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="tf-link-missing caption" style={{ marginTop: 2 }}>
          {expanded ? t("less") : t("more")}
        </button>
      )}
    </div>
  );
}

// Solo digitos y separador decimal: los montos no aceptan letras.
const numericOnly = (v: string) => v.replace(/[^\d.,]/g, "");

function toNumber(raw: string): number | null {
  if (!raw.trim()) return null;
  const n = Number(raw.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}


// Etapa: chip con el color de la etapa que abre la lista de etapas.
function StageMenu({ value, onChange }: { value: LeadStatus; onChange: (s: LeadStatus) => void }) {
  const t = useTranslations("dashboard.leads");
  const tp = useTranslations("dashboard.leads.panel");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        className={`tf-chip tf-chip--${STAGE_KEY[value]}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${tp("changeStage")}: ${t(`stages.${value}`)}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="tf-chip-dot" aria-hidden="true" />
        {t(`stages.${value}`)}
        <Icon icon={ChevronDown} small />
      </button>
      {open && (
        <ul role="listbox" aria-label={t("stage")} className="tf-menu" style={{ left: 0, top: "calc(100% + 4px)", margin: 0, listStyle: "none" }}>
          {STAGES.map((s) => (
            <li key={s}>
              <button
                type="button"
                role="option"
                aria-selected={s === value}
                className="tf-menu-item"
                style={{ width: "100%", boxSizing: "border-box", color: s === value ? "var(--text)" : undefined }}
                onClick={() => {
                  close();
                  onChange(s);
                }}
              >
                <span className="tf-chip-dot" style={{ background: STAGE_COLOR[s] }} aria-hidden="true" />
                {t(`stages.${s}`)}
                {s === value && <span style={{ marginLeft: "auto", display: "inline-flex" }}><Icon icon={Check} small /></span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Monto de la venta: sin monto es un boton; al editar, solo numeros.
function AmountRow({
  lead,
  suggestion,
  autoOpen,
  onSave,
}: {
  lead: LeadWithContact;
  suggestion: SuggestedAmount | null;
  autoOpen: boolean;
  onSave: (amount: number | null, currency: string) => void;
}) {
  const t = useTranslations("dashboard.leads");
  const tp = useTranslations("dashboard.leads.panel");
  const locale = useLocale();
  const [editing, setEditing] = useState(autoOpen);
  const [draft, setDraft] = useState(lead.amount != null ? String(lead.amount) : suggestion ? String(suggestion.amount) : "");
  const [currency, setCurrency] = useState(lead.currency ?? suggestion?.currency ?? "USD");
  const missing = lead.amount == null;

  const save = () => {
    const n = toNumber(draft);
    if (Number.isNaN(n)) return toast.error(t("amountInvalid"));
    setEditing(false);
    if (n !== lead.amount || currency !== lead.currency) onSave(n, currency);
  };

  return (
    <div className="tf-row" style={{ justifyContent: "space-between", flexWrap: "nowrap", minHeight: 36 }}>
      <label htmlFor="panel-amount" className="body" style={{ color: "var(--text-2)" }}>
        {tp("amount")}
      </label>
      {editing ? (
        <div
          style={{ display: "flex", alignItems: "center", gap: 4 }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) save();
          }}
        >
          <input
            id="panel-amount"
            autoFocus
            inputMode="decimal"
            value={draft}
            onChange={(e) => setDraft(numericOnly(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") setEditing(false);
            }}
            placeholder="0"
            className="tf-panel-num"
          />
          <select aria-label={t("currency")} value={currency} onChange={(e) => setCurrency(e.target.value)} className="tf-panel-select">
            {[...new Set([currency, ...CURRENCIES])].map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      ) : missing ? (
        <Button id="panel-amount" variant="success" size="sm" onClick={() => setEditing(true)}>
          {tp("addAmount")}
        </Button>
      ) : (
        <button type="button" id="panel-amount" onClick={() => setEditing(true)} title={tp("clickToEdit")} className="tf-inline-edit tf-amount" style={{ width: "auto" }}>
          {formatMoney(lead.amount!, lead.currency, locale)}
        </button>
      )}
    </div>
  );
}

// Precio cotizado: se edita con numero, moneda y por persona o total. Se
// guarda como texto ("$280 por persona"), el formato que usa la IA.
function QuoteField({ value, onSave }: { value: string; onSave: (value: string | null) => void }) {
  const t = useTranslations("dashboard.leads");
  const tp = useTranslations("dashboard.leads.panel");
  const parts = parseQuote(value);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(parts.amount != null ? String(parts.amount) : "");
  const [currency, setCurrency] = useState(parts.currency);
  const [perPerson, setPerPerson] = useState(parts.perPerson);

  const save = () => {
    const n = toNumber(draft);
    if (Number.isNaN(n)) return toast.error(t("amountInvalid"));
    setEditing(false);
    const next = n == null ? null : formatQuote(n, currency, perPerson);
    if ((next ?? "") !== value) onSave(next);
  };

  if (!editing) {
    return (
      value ? (
        <button type="button" onClick={() => setEditing(true)} title={tp("clickToEdit")} className="tf-inline-edit">
          {value}
        </button>
      ) : (
        <button type="button" className="tf-link-missing" onClick={() => setEditing(true)}>
          {tp("missing.quote")}
        </button>
      )
    );
  }
  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: 4 }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) save();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") save();
        if (e.key === "Escape") setEditing(false);
      }}
    >
      <div style={{ display: "flex", gap: 4 }}>
        <input
          autoFocus
          inputMode="decimal"
          aria-label={t("fields.quote")}
          value={draft}
          onChange={(e) => setDraft(numericOnly(e.target.value))}
          placeholder="0"
          className="tf-panel-num"
          style={{ flex: 1, width: "auto" }}
        />
        <select aria-label={t("currency")} value={currency} onChange={(e) => setCurrency(e.target.value)} className="tf-panel-select">
          {[...new Set([currency, ...CURRENCIES])].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <select
        aria-label={tp("quoteUnit")}
        value={perPerson ? "person" : "total"}
        onChange={(e) => setPerPerson(e.target.value === "person")}
        className="tf-panel-select"
        style={{ width: "100%" }}
      >
        <option value="person">{tp("perPerson")}</option>
        <option value="total">{tp("total")}</option>
      </select>
    </div>
  );
}

// Ficha del cliente siempre abierta a la derecha del chat (flag leadPanel,
// SidePanel del diseño): que esta pasando -> datos del viaje -> marcar
// reservado. En pantallas angostas no entra y queda el boton Ficha del
// encabezado con la ficha completa.
export default function ConversationLeadPanel({ lead, update, refresh, contactName, contactPhone, lastMessageIso }: ConversationLeadPanelProps) {
  return (
    <LeadSidePanel
      lead={lead}
      update={update}
      refresh={refresh}
      contactName={contactName}
      contactPhone={contactPhone}
      stale={!!lead && !isCurrentLead(lead, lastMessageIso)}
      className="tf-conv-panel"
    />
  );
}

interface LeadSidePanelProps extends Pick<ConversationLead, "update" | "refresh"> {
  lead: LeadWithContact | null | undefined;
  contactName: string | null;
  contactPhone: string;
  stale?: boolean;
  className?: string;
  style?: React.CSSProperties;
  /** Tablero de leads: boton Cerrar ficha y el telefono bajo el nombre */
  onClose?: () => void;
  /** Tablero de leads: link a la conversacion */
  conversationHref?: string | null;
  /** Al marcar Reservado desde el tablero: abre el monto */
  focusAmount?: boolean;
}

// La ficha (SidePanel del diseño), igual en el chat y en el tablero de leads.
export function LeadSidePanel({ lead, update, refresh, contactName, contactPhone, stale = false, className, style, onClose, conversationHref, focusAmount }: LeadSidePanelProps) {
  const t = useTranslations("dashboard.leads");
  const tTemp = useTranslations("dashboard.leads.temperature");
  const name = contactName || contactPhone || t("unknownContact");

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(contactPhone);
      toast.success(t("phoneCopied"));
    } catch {
      toast.error(contactPhone);
    }
  };

  return (
    <aside aria-label={onClose ? `${t("fichaTitle")}: ${name}` : t("fichaTitle")} className={`tf-panel ${className ?? ""}`} style={style}>
      <div className="tf-panel-head">
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <h2 className="section-title" style={{ margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</h2>
          {contactPhone && (phoneCountry(contactPhone) || contactName) && (
            <span className="caption tf-num" style={{ color: "var(--text-3)", marginTop: -4 }}>
              <CountryFlag phone={contactPhone} withName />
              {phoneCountry(contactPhone) && contactName ? " · " : null}
              {contactName ? formatPhone(contactPhone) : null}
            </span>
          )}
          {lead && (
            <div className="tf-row">
              {lead.contact?.channel === WEB_CHANNEL && <ChannelIcon channel={WEB_CHANNEL} variant="pill" />}
              <PanelStage lead={lead} update={update} />
              {lead.intent && showsTemperature(lead.status) && <TempChip temp={TEMP_KEY[lead.intent]}>{tTemp(TEMPERATURE[lead.intent].key)}</TempChip>}
            </div>
          )}
        </div>
        <div className="tf-row" style={{ flexWrap: "nowrap", flex: "none" }}>
          {contactPhone && <Button variant="ghost" iconOnly icon={Copy} onClick={copyPhone} title={t("copyPhone")} aria-label={t("copyPhone")} />}
          {onClose && <Button variant="ghost" iconOnly icon={X} onClick={onClose} title={t("close")} aria-label={t("close")} />}
        </div>
      </div>

      {lead === undefined ? (
        <div className="tf-panel-sec" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="tf-skel" style={{ height: 16 }} />)}
        </div>
      ) : lead ? (
        <PanelBody key={lead.id} lead={lead} update={update} refresh={refresh} stale={stale} focusAmount={focusAmount} inChat={!onClose} />
      ) : (
        <p className="tf-panel-sec body" style={{ margin: 0, color: "var(--text-2)" }}>{t("noLeadYet")}</p>
      )}

      {lead && conversationHref && (
        <div className="tf-panel-sec">
          <ButtonLink href={conversationHref} variant="secondary" icon={MessageSquare} style={{ width: "100%" }}>
            {t("openConversation")}
          </ButtonLink>
        </div>
      )}
    </aside>
  );
}

// Etapa en la cabecera de la ficha (Starter no tiene embudo: solo el chip).
function PanelStage({ lead, update }: Pick<ConversationLead, "update"> & { lead: LeadWithContact }) {
  const t = useTranslations("dashboard.leads");
  const { featureFlags } = useAuth();
  const celebrate = useCelebrateSale();
  if (!hasProFeature(featureFlags, "leadsBoard")) return <StageChip stage={STAGE_KEY[lead.status]}>{t(`stages.${lead.status}`)}</StageChip>;
  const setStage = (status: LeadStatus) => {
    if (status === lead.status) return;
    void update(lead.id, { status }).then((res) => {
      if (!res.ok) toast.error(res.error || t("saveError"));
      else if (status === "converted") celebrate();
    });
  };
  return <StageMenu value={lead.status} onChange={setStage} />;
}

function PanelBody({ lead, update, refresh, stale, focusAmount, inChat }: Pick<ConversationLead, "update" | "refresh"> & { lead: LeadWithContact; stale: boolean; inChat: boolean; focusAmount?: boolean }) {
  const t = useTranslations("dashboard.leads");
  const tp = useTranslations("dashboard.leads.panel");
  const locale = useLocale();
  const { featureFlags } = useAuth();
  // Starter: ficha simple. Corrige datos y anota el monto; el estado, el
  // resumen, el proximo paso, las reservas y el historial son de Pro.
  const simple = !hasProFeature(featureFlags, "leadsBoard");
  const { data: contactLeads } = useContactLeads(lead.contact_id);
  const past = (contactLeads ?? []).filter((l) => l.id !== lead.id);
  const [refreshing, setRefreshing] = useState(false);
  const [justWon, setJustWon] = useState(false);
  const closed = lead.status === "converted" || lead.status === "lost";
  const suggestion = suggestAmount(lead.metadata?.quote, lead.metadata?.group_size);

  const celebrate = useCelebrateSale();
  const run = async (patch: LeadPatch) => {
    const res = await update(lead.id, patch);
    if (!res.ok) toast.error(res.error || t("saveError"));
    return res.ok;
  };
  const saveField = (field: LeadField) => (value: string | null) => void run({ fields: { [field]: value } });
  const markBooked = () => {
    if (lead.amount == null) setJustWon(true);
    void run({ status: "converted" }).then((ok) => ok && celebrate());
  };

  const web = lead.contact?.channel === WEB_CHANNEL;
  const withContact = web || hasFeature(featureFlags, "leadContact");
  const fields = (simple ? SIMPLE_FIELDS : TRIP_FIELDS).flatMap((f): LeadField[] => (f === "travel_date" && withContact ? [f, "travel_time"] : [f]));
  // Precio por persona × grupo, para no sacar la calculadora.
  const quote = parseQuote(fieldValue(lead, "quote"));
  const people = groupCount(lead.metadata?.group_size);
  const quoteTotal = quote.perPerson && quote.amount != null && people ? Math.round(quote.amount * people * 100) / 100 : null;
  const summary = fieldValue(lead, "summary");
  const nextStep = fieldValue(lead, "next_step");

  const refreshNow = async () => {
    setRefreshing(true);
    const ok = await refresh(lead.id);
    setRefreshing(false);
    if (!ok) toast.error(t("refreshError"));
  };

  return (
    <>
      {stale && !simple && (
        <div className="tf-panel-sec">
          <Alert
            tone="info"
            title={tp("staleNotice", {
              stage: t(`stages.${lead.status}`).toLowerCase(),
              date: new Date(lead.closed_at ?? lead.updated_at).toLocaleDateString(locale, { day: "numeric", month: "short" }),
            })}
            actions={
              <Button variant="secondary" size="sm" onClick={refreshNow} disabled={refreshing}>
                {refreshing ? t("refreshing") : t("refreshClosed")}
              </Button>
            }
          />
        </div>
      )}

      {!simple && (
        <div className="tf-panel-sec">
          <div className="tf-panel-sec-title">
            <span>{tp("whatsHappening")}</span>
            <Button
              variant="ghost"
              size="sm"
              icon={Sparkles}
              onClick={refreshNow}
              disabled={refreshing}
              title={closed ? t("refreshClosedHint") : t("fichaHint")}
              style={{ letterSpacing: "normal", textTransform: "none" }}
            >
              {refreshing ? t("refreshing") : closed ? t("refreshClosed") : t("refresh")}
            </Button>
          </div>
          <InlineText value={summary} multiline clamp onSave={saveField("summary")} className="tf-ai" emptyLabel={tp("addSummary")} label={t("summary")} />
          <div className="tf-next">
            <Icon icon={ArrowRight} small />
            <span style={{ flex: 1, minWidth: 0 }}>
              <b style={{ fontWeight: 500 }}>{tp("nextStep")}</b>{" "}
              <InlineText value={nextStep} multiline clamp onSave={saveField("next_step")} className="tf-next-text" emptyLabel={tp("addNextStep")} label={t("fields.next_step")} />
            </span>
          </div>
        </div>
      )}

      {withContact && (
        <div className="tf-panel-sec">
          <div className="tf-panel-sec-title">{tp("customer")}</div>
          <dl className="tf-dl">
            {(web ? WEB_CONTACT_FIELDS : CONTACT_FIELDS).map((f) => (
              <Fragment key={`${f}-${fieldValue(lead, f)}`}>
                <dt>
                  <Icon icon={FIELD_ICON[f]!} small />
                  {tp(`labels.${f}`)}
                </dt>
                <dd className={fieldValue(lead, f) ? undefined : "tf-missing"} style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                  <InlineText value={fieldValue(lead, f)} onSave={saveField(f)} emptyLabel={tp(`missing.${f}`)} label={tp(`labels.${f}`)} />
                </dd>
              </Fragment>
            ))}
          </dl>
        </div>
      )}

      <div className="tf-panel-sec">
        <div className="tf-panel-sec-title">{tp("trip")}</div>
        <dl className="tf-dl">
          {fields.map((f) => (
            <Fragment key={`${f}-${fieldValue(lead, f)}`}>
              <dt>
                {FIELD_ICON[f] && <Icon icon={FIELD_ICON[f]!} small />}
                {tp(`labels.${f}`)}
              </dt>
              <dd className={fieldValue(lead, f) ? undefined : "tf-missing"} style={{ minWidth: 0 }}>
                {f === "quote" ? (
                  <QuoteField value={fieldValue(lead, f)} onSave={saveField(f)} />
                ) : (
                  <InlineText value={fieldValue(lead, f)} multiline={f === "needs"} onSave={saveField(f)} emptyLabel={tp(`missing.${f}`)} label={tp(`labels.${f}`)} />
                )}
              </dd>
              {f === "quote" && quoteTotal != null && (
                <>
                  <dt>{tp("quoteTotal")}</dt>
                  <dd>
                    <span className="tf-amount">{formatMoney(quoteTotal, quote.currency, locale)}</span>
                    <span className="caption tf-num" style={{ marginLeft: 6, color: "var(--text-3)" }}>
                      {formatMoney(quote.amount!, quote.currency, locale)} × {people}
                    </span>
                  </dd>
                </>
              )}
            </Fragment>
          ))}
        </dl>
      </div>

      {!simple && hasFeature(featureFlags, "bookings") && (
        <div className="tf-panel-sec empty:hidden">
          <LeadBookings lead={lead} />
        </div>
      )}

      {simple && (
        <div className="tf-panel-sec">
          <ProLockFor feature="leadsBoard" variant="inline" copyKey="ficha" />
        </div>
      )}

      {!simple && past.length > 0 && (
        <div className="tf-panel-sec">
          <div className="tf-panel-sec-title">{t("history", { count: past.length })}</div>
          <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 6 }}>
            {past.map((p) => (
              <li key={p.id} className="caption" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                  <span className="tf-chip-dot" style={{ background: STAGE_COLOR[p.status] }} aria-hidden="true" />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text)" }}>{p.tour_interest || t("noTourYet")}</span>
                </span>
                <span className="tf-num" style={{ color: "var(--text-3)", flex: "none" }}>
                  {p.status === "converted" && p.amount != null ? formatMoney(p.amount, p.currency, locale) : t(`stages.${p.status}`)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="tf-panel-sec">
        {/* En Starter no hay "Reservado": el monto se anota siempre. */}
        {simple || lead.status === "converted" ? (
          <AmountRow
            key={`${lead.amount}-${lead.currency}`}
            lead={lead}
            suggestion={suggestion}
            autoOpen={(justWon || !!focusAmount) && lead.amount == null}
            onSave={(amount, currency) => {
              setJustWon(false);
              void run({ amount, currency });
            }}
          />
        ) : inChat ? null : (
          <Button variant="success" size="lg" icon={Check} onClick={markBooked} style={{ width: "100%" }}>
            {suggestion ? tp("markBookedAmount", { amount: formatMoney(suggestion.amount, suggestion.currency, locale) }) : tp("markBooked")}
          </Button>
        )}
        <span className="caption" style={{ color: "var(--text-3)", textAlign: "center" }} title={t("fichaHint")}>
          {t("updated", { when: timeAgo(lead.updated_at, locale) })}
        </span>
      </div>
    </>
  );
}
