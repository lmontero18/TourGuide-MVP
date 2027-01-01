"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Calendar, Check, Globe, Languages, MapPin, RefreshCw, Users } from "lucide-react";
import type { LeadWithContact } from "@/hooks/useLeads";
import type { LeadStatus } from "@/types";
import { STAGES, STAGE_COLOR, STAGE_KEY, TEMPERATURE, TEMP_KEY, formatMoney, showsTemperature, timeAgo } from "./leadMeta";
import { cleanText } from "@/lib/leads/emptyValue";
import { suggestAmount } from "@/lib/leads/quoteAmount";
import { Button, Chip, Icon, KanbanColumn, LeadCard, StageChip, Table, TempChip, Tr } from "@/components/ui/tourfy";

interface LeadBoardProps {
  leads: LeadWithContact[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (id: string, status: LeadStatus) => void;
}

// Oportunidades anteriores del mismo cliente: reservas y total.
interface History {
  previous: number;
  booked: number;
}

// Cliente que vuelve: para cada lead abierto, cuantas oportunidades
// anteriores (y reservas) tiene el mismo contacto.
function useHistory(leads: LeadWithContact[]) {
  return useMemo(() => {
    const map = new Map<string, History>();
    for (const lead of leads) {
      if (lead.status === "converted" || lead.status === "lost") continue;
      const prior = leads.filter((o) => o.contact_id === lead.contact_id && o.id !== lead.id && o.created_at < lead.created_at);
      if (prior.length) map.set(lead.id, { previous: prior.length, booked: prior.filter((o) => o.status === "converted").length });
    }
    return map;
  }, [leads]);
}

const OPEN: LeadStatus[] = ["new", "contacted", "qualified"];

function BoardCard({ lead, selected, onSelect, onMove, history }: { lead: LeadWithContact; selected: boolean; onSelect: () => void; onMove: LeadBoardProps["onMove"]; history?: History }) {
  const t = useTranslations("dashboard.leads");
  const tp = useTranslations("dashboard.leads.panel");
  const tChannel = useTranslations("dashboard.inbox.channels");
  const locale = useLocale();
  const m = lead.metadata ?? {};
  const date = cleanText(m.travel_date);
  const group = cleanText(m.group_size);
  const lang = cleanText(m.language);
  const pickup = cleanText(m.pickup);
  const open = OPEN.includes(lead.status);
  const suggestion = lead.status === "qualified" ? suggestAmount(m.quote, m.group_size) : null;
  const amount =
    lead.status === "converted" && lead.amount != null
      ? formatMoney(lead.amount, lead.currency, locale)
      : suggestion
        ? formatMoney(suggestion.amount, suggestion.currency, locale)
        : null;
  const nextStep = lead.status === "qualified" ? cleanText(lead.next_step) : null;

  return (
    <div
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/lead-id", lead.id)}
    >
      <LeadCard
        name={lead.contact?.name || lead.contact?.phone || t("unknownContact")}
        sub={cleanText(lead.tour_interest) || t("noTourYet")}
        selected={selected}
        onOpen={onSelect}
        chips={
          ((lead.intent && showsTemperature(lead.status)) || (history && history.previous > 0)) && (
            <>
              {lead.intent && showsTemperature(lead.status) && <TempChip temp={TEMP_KEY[lead.intent]}>{t(`temperature.${TEMPERATURE[lead.intent].key}`)}</TempChip>}
              {history && history.previous > 0 && (
                <span title={t("recurrentHint", { booked: history.booked, previous: history.previous })}>
                  <Chip tone="negocio" icon={RefreshCw}>{t("recurrent")}</Chip>
                </span>
              )}
            </>
          )
        }
        next={nextStep}
        meta={
          <>
            {date ? <span><Icon icon={Calendar} small />{date}</span> : open && <span className="tf-missing"><Icon icon={Calendar} small />{tp("missing.travel_date")}</span>}
            {group ? <span><Icon icon={Users} small />{group}</span> : open && <span className="tf-missing"><Icon icon={Users} small />{tp("missing.group_size")}</span>}
            {lang && <span><Icon icon={Languages} small />{lang}</span>}
            {lead.contact?.channel === "web" && <span><Icon icon={Globe} small />{tChannel("web")}</span>}
            {pickup && <span><Icon icon={MapPin} small />{pickup}</span>}
          </>
        }
        footStart={amount && <span className="tf-amount">{amount}</span>}
        footEnd={
          lead.status === "qualified" ? (
            <Button
              variant="success"
              size="sm"
              icon={Check}
              onClick={(e) => {
                e.stopPropagation();
                onMove(lead.id, "converted");
              }}
            >
              {t("stages.converted")}
            </Button>
          ) : (
            <span className="tf-msg-meta">{timeAgo(lead.updated_at, locale)}</span>
          )
        }
      />
    </div>
  );
}

// Embudo por etapas (02-Leads). Las tarjetas se arrastran entre columnas, o
// se mueven desde la ficha.
export default function LeadBoard({ leads, selectedId, onSelect, onMove }: LeadBoardProps) {
  const t = useTranslations("dashboard.leads");
  const [over, setOver] = useState<LeadStatus | null>(null);
  const history = useHistory(leads);

  return (
    <div className="tf-board">
      {STAGES.map((stage) => {
        const cards = leads.filter((l) => l.status === stage);
        return (
          <div
            key={stage}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(stage);
            }}
            onDragLeave={() => setOver((o) => (o === stage ? null : o))}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const id = e.dataTransfer.getData("text/lead-id");
              if (id) onMove(id, stage);
            }}
            className={over === stage ? "tf-board-col is-over" : "tf-board-col"}
          >
            <KanbanColumn title={t(`stages.${stage}`)} color={STAGE_COLOR[stage]} count={cards.length}>
              {cards.map((lead) => (
                <BoardCard key={lead.id} lead={lead} selected={lead.id === selectedId} onSelect={() => onSelect(lead.id)} onMove={onMove} history={history.get(lead.id)} />
              ))}
              {cards.length === 0 && (
                <p className="caption" style={{ margin: 0, padding: "16px 4px", textAlign: "center", color: "var(--text-3)" }}>
                  {t(`emptyStage.${stage}`)}
                </p>
              )}
            </KanbanColumn>
          </div>
        );
      })}
    </div>
  );
}

// Vista Lista: la misma informacion en una tabla.
export function LeadList({ leads, selectedId, onSelect }: Omit<LeadBoardProps, "onMove">) {
  const t = useTranslations("dashboard.leads");
  const tl = useTranslations("dashboard.leads.list");
  const locale = useLocale();
  return (
    <Table>
      <thead>
        <tr>
          <th>{tl("name")}</th>
          <th>{tl("tour")}</th>
          <th>{t("stage")}</th>
          <th>{tl("temperature")}</th>
          <th>{tl("date")}</th>
          <th className="tf-r">{tl("amount")}</th>
          <th className="tf-r">{tl("updated")}</th>
        </tr>
      </thead>
      <tbody>
        {leads.map((lead) => (
          <Tr key={lead.id} onOpen={() => onSelect(lead.id)} selected={lead.id === selectedId}>
            <td style={{ fontWeight: 500 }}>{lead.contact?.name || lead.contact?.phone || t("unknownContact")}</td>
            <td style={{ color: "var(--text-2)" }}>{cleanText(lead.tour_interest) || "—"}</td>
            <td><StageChip stage={STAGE_KEY[lead.status]}>{t(`stages.${lead.status}`)}</StageChip></td>
            <td>{lead.intent && showsTemperature(lead.status) ? <TempChip temp={TEMP_KEY[lead.intent]}>{t(`temperature.${TEMPERATURE[lead.intent].key}`)}</TempChip> : "—"}</td>
            <td style={{ color: "var(--text-2)" }}>{cleanText(lead.metadata?.travel_date) || "—"}</td>
            <td className="tf-r tf-num">{lead.amount != null ? formatMoney(lead.amount, lead.currency, locale) : "—"}</td>
            <td className="tf-r tf-num" style={{ color: "var(--text-3)" }}>{timeAgo(lead.updated_at, locale)}</td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
