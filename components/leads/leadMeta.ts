import type { Lead, LeadDetails, LeadIntent, LeadStatus } from "@/types";
import type { StageKey, TempKey } from "@/components/ui/tourfy/Chip";

export const STAGES: LeadStatus[] = ["new", "contacted", "qualified", "converted", "lost"];

// Campos de la ficha en el orden en que se muestran.
export const FICHA_FIELDS: ("tour_interest" | keyof LeadDetails | "next_step")[] = [
  "tour_interest",
  "travel_date",
  "group_size",
  "quote",
  "pickup",
  "needs",
  "language",
  "next_step",
];

export const TEMPERATURE: Record<LeadIntent, { key: "cold" | "warm" | "hot"; className: string }> = {
  browsing: { key: "cold", className: "bg-slate-100 text-slate-500" },
  quoting: { key: "warm", className: "bg-amber-50 text-amber-700" },
  ready: { key: "hot", className: "bg-orange-50 text-orange-700" },
};

export const STAGE_DOT: Record<LeadStatus, string> = {
  new: "bg-slate-400",
  contacted: "bg-blue-500",
  qualified: "bg-amber-500",
  converted: "bg-green-500",
  lost: "bg-slate-300",
};

export function timeAgo(iso: string, locale: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

export function formatMoney(amount: number, currency: string | null, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: currency || "USD", maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${amount} ${currency ?? ""}`.trim();
  }
}

// Una oportunidad cerrada (reservado/perdido) deja de describir la conversacion
// cuando el cliente vuelve a escribir despues: es otro tema, no el tour que ya
// reservo. La bandeja y el aviso del chat no la muestran como la actual.
export function isCurrentLead(lead: Pick<Lead, "status" | "closed_at" | "updated_at">, lastMessageIso: string | null): boolean {
  if (lead.status !== "converted" && lead.status !== "lost") return true;
  if (!lastMessageIso) return true;
  return new Date(lastMessageIso).getTime() <= new Date(lead.closed_at ?? lead.updated_at).getTime();
}

// Etapa y temperatura -> claves del design system (StageChip / TempChip).
export const STAGE_KEY: Record<LeadStatus, StageKey> = {
  new: "nuevo",
  contacted: "cotizando",
  qualified: "listo",
  converted: "reservado",
  lost: "perdido",
};

// Color de la etapa (punto del embudo, barra de la columna del tablero).
export const STAGE_COLOR: Record<LeadStatus, string> = {
  new: "var(--stage-nuevo)",
  contacted: "var(--stage-cotizando)",
  qualified: "var(--stage-listo)",
  converted: "var(--stage-reservado)",
  lost: "var(--stage-perdido)",
};

export const TEMP_KEY: Record<LeadIntent, TempKey> = {
  browsing: "frio",
  quoting: "tibio",
  ready: "caliente",
};

// Frio/Tibio/Caliente es para leads abiertos: en Reservado o Perdido ya no dice
// nada y confunde (pedido de Luis, 4/12).
export const showsTemperature = (status: string) => status !== "converted" && status !== "lost";
