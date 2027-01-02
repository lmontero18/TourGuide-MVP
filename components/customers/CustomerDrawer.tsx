"use client";

import { useEffect } from "react";
import { Copy, Globe, HeartHandshake, Languages, Mail, MapPin, MessageSquare, Users, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import CountryFlag from "@/components/conversations/CountryFlag";
import { STAGE_COLOR, formatMoney } from "@/components/leads/leadMeta";
import { Button, ButtonLink, DataList, PanelSection } from "@/components/ui/tourfy";
import { useCustomerTrips } from "@/hooks/useCustomers";
import { bookedTotals, isReturning, type Customer, type CustomerTrip } from "@/lib/customers";
import { cleanText, firstText } from "@/lib/leads/emptyValue";
import { formatPhone } from "@/lib/utils";
import CopyEmail from "./CopyEmail";
import CustomerNotes from "./CustomerNotes";
import { ReturningChip, useCustomerName } from "./CustomerTable";

interface CustomerDrawerProps {
  customer: Customer;
  onClose: () => void;
}

// Ficha del cliente encima de la lista (misma caja que la ficha de Leads):
// notas, todos sus viajes y sus datos.
export default function CustomerDrawer({ customer, onClose }: CustomerDrawerProps) {
  const t = useTranslations("dashboard.customers");
  const tl = useTranslations("dashboard.leads");
  const name = useCustomerName()(customer);
  const { data: trips } = useCustomerTrips(customer.id);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copyPhone = async () => {
    if (!customer.phone) return;
    try {
      await navigator.clipboard.writeText(customer.phone);
      toast.success(tl("phoneCopied"));
    } catch {
      toast.error(customer.phone);
    }
  };

  // Los viajes vienen del mas nuevo al mas viejo: gana el dato mas reciente.
  const email = firstText((trips ?? []).map((trip) => trip.metadata?.email));
  const language = firstText((trips ?? []).map((trip) => trip.metadata?.language));
  const country = firstText((trips ?? []).map((trip) => trip.metadata?.country));
  const needs = firstText((trips ?? []).map((trip) => trip.metadata?.needs));
  // El grupo y el hotel cambian en cada viaje: solo los del ultimo.
  const group = useGroupText()(cleanText(trips?.[0]?.metadata?.group_size));
  const pickup = cleanText(trips?.[0]?.metadata?.pickup);

  return (
    <>
      <div aria-hidden="true" onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 30, background: "var(--overlay)" }} />
      <div className="tf-drawer">
        <aside className="tf-panel" aria-label={t("card", { name })} style={{ width: "100%", borderRadius: 0, borderWidth: "0 0 0 1px", overflow: "auto" }}>
          <div className="tf-panel-head">
            <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
              <h2 className="section-title" style={{ margin: 0, overflowWrap: "anywhere" }}>{name}</h2>
              {customer.phone && (
                <span className="caption tf-num" style={{ color: "var(--text-3)", marginTop: -4 }}>
                  <CountryFlag phone={customer.phone} withName />
                  {customer.name?.trim() && <> · {formatPhone(customer.phone)}</>}
                </span>
              )}
              {isReturning(customer) && <div className="tf-row"><ReturningChip /></div>}
            </div>
            <div className="tf-row" style={{ flexWrap: "nowrap", flex: "none" }}>
              {customer.phone && <Button variant="ghost" iconOnly icon={Copy} onClick={() => void copyPhone()} title={tl("copyPhone")} aria-label={tl("copyPhone")} />}
              <Button variant="ghost" iconOnly icon={X} onClick={onClose} title={tl("close")} aria-label={tl("close")} />
            </div>
          </div>

          <CustomerNotes contactId={customer.id} />
          <Trips trips={trips} />

          <PanelSection title={t("details")}>
            <DataList
              items={[
                { icon: Mail, label: tl("panel.labels.email"), value: email ? <CopyEmail email={email} /> : undefined, missing: tl("panel.missing.email") },
                { icon: Languages, label: tl("panel.labels.language"), value: language ?? undefined, missing: tl("panel.missing.language") },
                // Estos salen solo cuando el cliente los dijo.
                ...(country ? [{ icon: Globe, label: tl("panel.labels.country"), value: country }] : []),
                ...(group ? [{ icon: Users, label: tl("panel.labels.group_size"), value: group }] : []),
                ...(pickup ? [{ icon: MapPin, label: tl("panel.labels.pickup"), value: pickup }] : []),
                ...(needs ? [{ icon: HeartHandshake, label: tl("panel.labels.needs"), value: needs }] : []),
              ]}
            />
          </PanelSection>
          <PanelSection>
            <ButtonLink href={`/conversations/${customer.conversation_id}`} variant="secondary" icon={MessageSquare} style={{ width: "100%" }}>
              {tl("openConversation")}
            </ButtonLink>
          </PanelSection>
        </aside>
      </div>
    </>
  );
}

// "4" → "4 personas"; "2 adultos y 1 niño" queda como lo escribio la IA.
function useGroupText() {
  const t = useTranslations("dashboard.customers.trips");
  return (value: string | null) => (value && /^\d{1,4}$/.test(value) ? t("people", { count: Number(value) }) : value);
}

function Trips({ trips }: { trips: CustomerTrip[] | undefined }) {
  const t = useTranslations("dashboard.customers.trips");
  const tl = useTranslations("dashboard.leads");
  const locale = useLocale();
  const groupText = useGroupText();

  if (!trips) {
    return (
      <PanelSection title={t("title")}>
        {[0, 1].map((i) => <div key={i} className="tf-skel" style={{ height: 16 }} aria-hidden />)}
      </PanelSection>
    );
  }
  const booked = trips.filter((trip) => trip.status === "converted").length;
  const totals = bookedTotals(trips);

  return (
    <PanelSection title={trips.length > 0 ? `${t("title")} (${trips.length})` : t("title")}>
      {trips.length === 0 && <span className="body" style={{ color: "var(--text-3)" }}>{t("empty")}</span>}
      {trips.length > 0 && (
        <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 12 }}>
          {trips.map((trip) => {
            const detail = [cleanText(trip.metadata?.travel_date), groupText(cleanText(trip.metadata?.group_size))].filter(Boolean).join(" · ");
            const stage = tl(`stages.${trip.status}`);
            return (
              <li key={trip.id} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <span style={{ display: "flex", gap: 8, minWidth: 0 }}>
                  <span className="tf-chip-dot" style={{ background: STAGE_COLOR[trip.status], marginTop: 7, flex: "none" }} aria-hidden="true" />
                  <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <span className="body">{cleanText(trip.tour_interest) ?? tl("noTourYet")}</span>
                    {detail && <span className="caption" style={{ color: "var(--text-3)" }}>{detail}</span>}
                  </span>
                </span>
                <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flex: "none" }}>
                  {trip.amount != null && <span className="body tf-num">{formatMoney(trip.amount, trip.currency, locale)}</span>}
                  <span className="caption" style={{ color: "var(--text-3)", lineHeight: trip.amount == null ? "20px" : undefined }}>{stage}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {booked > 1 && totals.length > 0 && (
        <div className="tf-row body" style={{ justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          <span style={{ color: "var(--text-2)" }}>{t("total", { count: booked })}</span>
          <span className="tf-amount">{totals.map(([currency, sum]) => formatMoney(sum, currency, locale)).join(" + ")}</span>
        </div>
      )}
    </PanelSection>
  );
}
