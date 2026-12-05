"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { KnowledgeEdit, Tour } from "@/types";
import SaveStatus, { type SaveState } from "./SaveStatus";
import LastEdit from "./LastEdit";
import { AlertCircle, Bot, ChevronDown, Plus, Trash2, X } from "lucide-react";
import { Button, Field, Icon, TextareaField } from "@/components/ui/tourfy";
import Link from "next/link";
import { CURRENCIES, currencySymbol } from "@/lib/currencies";
import { fromRows, isOrgRow, toRows, type PriceRow } from "@/lib/tours/priceRows";

interface TourDrawerProps {
  tour: Tour | null;
  saveState: SaveState;
  // Quien modifico este tour por ultima vez.
  lastEdit?: KnowledgeEdit | null;
  onChange: (tour: Tour) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
  // Agentes: ven el tour pero no lo cambian (CODE-200).
  readOnly?: boolean;
  // Monedas de la agencia (bot_config.currencies): con dos, cada precio tiene
  // una casilla por moneda.
  currencies?: string[];
}

// Sugerencias que se muestran traducidas segun el idioma; el valor elegido se
// guarda tal cual (texto libre del tour).
const PRESETS = ["adult", "child", "group", "private", "local", "foreigner"] as const;
const CATEGORIES = ["dayTour", "trek", "adventure", "multiDay", "transfer"] as const;

// Misma forma que renderTour en lib/bot/compilePrompt.ts: asi le llega al bot.
function botLine(tour: Tour) {
  const prices = (tour.prices ?? [])
    .filter((p) => Number.isFinite(p.amount) && p.currency)
    .map((p) => `${p.label ? `${p.label} ` : ""}${p.amount} ${p.currency}`)
    .join(" · ");
  const name = tour.name.trim();
  const category = tour.category?.trim();
  const head = category ? `${name} (${category})` : name;
  const detail = [prices, tour.info.trim()].filter(Boolean).join(" · ");
  return detail ? `- ${head}: ${detail}` : `- ${head}`;
}

// "30.000" y "30,000" son treinta mil (asi se escribe en LATAM), no 30. Una
// coma sola con 1-2 decimales es decimal ("12,5"). Lo que no es numero: NaN.
export function parseAmount(raw: string): number {
  const v = raw.replace(/[\s$₡€]/g, "");
  if (v === "") return NaN;
  if (/^\d{1,3}([.,]\d{3})+$/.test(v)) return Number(v.replace(/[.,]/g, ""));
  if (/^\d{1,3}(,\d{3})+\.\d+$/.test(v)) return Number(v.replace(/,/g, ""));
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(v)) return Number(v.replace(/\./g, "").replace(",", "."));
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

// Monto con estado de texto propio: un input controlado por numero no deja
// escribir "12." ni borrar del todo.
function AmountInput({ value, onChange, label, placeholder, invalid, priceRef }: {
  value: number; onChange: (n: number) => void; label: string; placeholder: string; invalid: boolean; priceRef: string;
}) {
  const [text, setText] = useState(Number.isFinite(value) ? String(value) : "");
  return (
    <input
      aria-label={label}
      aria-invalid={invalid || undefined}
      data-price={priceRef}
      inputMode="decimal"
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parseAmount(e.target.value));
      }}
      style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}
    />
  );
}

// Panel lateral de edicion de un tour. Los cambios se guardan solos (la
// pagina hace el guardado con debounce) y el estado se muestra abajo.
export default function TourDrawer({ tour, saveState, lastEdit, onChange, onDelete, onClose, readOnly = false, currencies = [] }: TourDrawerProps) {
  const t = useTranslations("dashboard.tours");
  const open = !!tour;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const prices = tour?.prices ?? [];
  const dual = currencies.length > 1;
  const rows = toRows(prices, dual ? currencies : []);
  const setRows = (next: PriceRow[]) => tour && onChange({ ...tour, prices: fromRows(next, dual ? currencies : []) });
  const updateRow = (i: number, patch: Partial<PriceRow>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const setAmount = (i: number, currency: string, amount: number) => updateRow(i, { amounts: { ...rows[i].amounts, [currency]: amount } });
  // Cambiar la moneda de una fila suelta (una sola moneda).
  const setCurrency = (i: number, from: string, to: string) => {
    const { [from]: amount, ...rest } = rows[i].amounts;
    updateRow(i, { amounts: { ...rest, [to]: amount } });
  };
  // Al agregar un precio el cursor va directo a lo que falta: el nombre si es
  // "Agregar precio", el monto si vino de una sugerencia ("Adulto").
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    if (!focusNext.current) return;
    document.querySelector<HTMLInputElement>(`[data-price="${focusNext.current}"]`)?.focus();
    focusNext.current = null;
  }, [rows.length]);
  const addPrice = (label: string) => {
    focusNext.current = `${rows.length}-${label ? "amount" : "label"}`;
    // Con dos monedas: una casilla por moneda. Si no: la moneda principal de
    // la agencia, o la del ultimo precio.
    const amounts: Record<string, number> = dual
      ? Object.fromEntries(currencies.map((c) => [c, NaN]))
      : { [currencies[0] ?? prices.at(-1)?.currency ?? "USD"]: NaN };
    setRows([...rows, { label, amounts }]);
  };
  const usedLabels = new Set(rows.map((r) => r.label.trim().toLowerCase()).filter(Boolean));

  if (!tour) return null;
  return (
    <>
      <div aria-hidden="true" onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 30, background: "var(--overlay)" }} />
      <aside
        aria-label={t("detailTitle", { name: tour.name || t("untitled") })}
        className="tf-panel tf-drawer"
        style={{ width: 440, borderRadius: 0, borderWidth: "0 0 0 1px", overflow: "auto" }}
      >
        <div className="tf-panel-head">
          <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 0 }}>
            <textarea
              value={tour.name}
              onChange={(e) => onChange({ ...tour, name: e.target.value })}
              rows={1}
              readOnly={readOnly}
              aria-label={t("tourName")}
              placeholder={t("tourNamePlaceholder")}
              className="section-title tf-title-edit"
            />
            <span className="caption tf-row" style={{ color: "var(--text-3)", gap: 8 }}>
              {readOnly ? <LastEdit edit={lastEdit} /> : <>{t("autosaves")} <SaveStatus state={saveState} /></>}
            </span>
          </div>
          <Button variant="ghost" iconOnly icon={X} onClick={onClose} aria-label={t("close")} />
        </div>

        <fieldset disabled={readOnly} style={{ border: 0, margin: 0, padding: 0, minWidth: 0, display: "contents" }}>
          <div className="tf-panel-sec">
            <Field
              label={t("type")}
              id="tour-category"
              list="tour-category-options"
              value={tour.category ?? ""}
              onChange={(e) => onChange({ ...tour, category: e.target.value })}
              placeholder={t("categoryPlaceholder")}
            />
            <datalist id="tour-category-options">
              {CATEGORIES.map((c) => <option key={c} value={t(`categories.${c}`)} />)}
            </datalist>
          </div>

          <div className="tf-panel-sec">
            <div className="tf-panel-sec-title">{t("prices")}</div>
            {!readOnly && <span className="tf-field-help" style={{ marginTop: -4 }}>{t("pricesHint")}</span>}

            {rows.length === 0 ? (
              <div className="tf-prices-empty">
                <span className="body" style={{ color: "var(--text-2)" }}>{readOnly ? t("noPricesReadOnly") : t("noPrices")}</span>
              </div>
            ) : (
              <div className="tf-prices">
                <div className={`tf-price-row tf-price-head${readOnly ? " is-readonly" : ""}`} aria-hidden="true">
                  <span>{t("priceFor")}</span>
                  {dual ? currencies.map((c) => <span key={c}>{currencySymbol(c)} {c}</span>) : <><span>{t("amount")}</span><span>{t("currency")}</span></>}
                </div>
                {rows.map((row, i) => {
                  const codes = Object.keys(row.amounts);
                  const missing = codes.every((c) => !Number.isFinite(row.amounts[c]));
                  const byCurrency = isOrgRow(row, currencies);
                  return (
                    <div key={i} className="tf-price-item">
                      <div className={`tf-price-row${readOnly ? " is-readonly" : ""}`}>
                        <div className="tf-input">
                          <input
                            aria-label={t("priceFor")}
                            data-price={`${i}-label`}
                            value={row.label}
                            placeholder={t("priceForPlaceholder")}
                            onChange={(e) => updateRow(i, { label: e.target.value })}
                          />
                        </div>
                        {byCurrency ? (
                          currencies.map((c, k) => (
                            <div key={c} className={`tf-input tf-input--money${missing && !readOnly ? " is-error" : ""}`}>
                              <span className="tf-money-sym" aria-hidden="true">{currencySymbol(c)}</span>
                              <AmountInput
                                key={`${tour.id}-${i}-${c}-${rows.length}`}
                                label={`${t("amount")} ${c}`}
                                placeholder={t("amountPlaceholder")}
                                invalid={missing}
                                priceRef={k === 0 ? `${i}-amount` : `${i}-amount-${c}`}
                                value={row.amounts[c] ?? NaN}
                                onChange={(amount) => setAmount(i, c, amount)}
                              />
                            </div>
                          ))
                        ) : (
                          codes.slice(0, 1).map((c) => (
                            <div key={c} style={{ display: "contents" }}>
                              <div className={`tf-input${missing && !readOnly ? " is-error" : ""}`}>
                                <AmountInput
                                  key={`${tour.id}-${i}-${c}-${rows.length}`}
                                  label={t("amount")}
                                  placeholder={t("amountPlaceholder")}
                                  invalid={missing}
                                  priceRef={`${i}-amount`}
                                  value={row.amounts[c]}
                                  onChange={(amount) => setAmount(i, c, amount)}
                                />
                              </div>
                              <div className="tf-input tf-input--select">
                                <select aria-label={t("currency")} value={c} onChange={(e) => setCurrency(i, c, e.target.value)}>
                                  {[...new Set([c, ...CURRENCIES])].map((x) => <option key={x}>{x}</option>)}
                                </select>
                                <Icon icon={ChevronDown} small />
                              </div>
                            </div>
                          ))
                        )}
                        {!readOnly && <Button variant="ghost" iconOnly icon={Trash2} onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={t("removePrice")} title={t("removePrice")} />}
                      </div>
                      {missing && !readOnly && (
                        <span className="tf-field-error">
                          <Icon icon={AlertCircle} small />
                          {t("missingAmount")}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {!readOnly && (
              <>
                <Button icon={Plus} onClick={() => addPrice("")} style={{ alignSelf: "flex-start" }}>
                  {t("addPrice")}
                </Button>
                <div className="tf-row" style={{ flexWrap: "wrap", gap: 6 }}>
                  <span className="caption" style={{ color: "var(--text-3)", marginRight: 2 }}>{t("quickAdd")}</span>
                  {PRESETS.map((preset) => t(`presets.${preset}`))
                    .filter((label) => !usedLabels.has(label.toLowerCase()))
                    .map((label) => (
                      <button key={label} type="button" className="tf-chip tf-chip--neutral" onClick={() => addPrice(label)}>
                        <Icon icon={Plus} small />
                        {label}
                      </button>
                    ))}
                </div>
                <span className="tf-field-help">
                  {dual
                    ? t("currencies.dual", { main: currencies[0], other: currencies[1] })
                    : t("currencies.single")}{" "}
                  <Link href="/settings/bot#monedas" style={{ color: "var(--text)", textDecoration: "underline", textUnderlineOffset: 3 }}>{t("currencies.change")}</Link>
                </span>
              </>
            )}
          </div>

          <div className="tf-panel-sec">
            <TextareaField
              label={t("details")}
              id="tour-info"
              rows={5}
              value={tour.info}
              onChange={(e) => onChange({ ...tour, info: e.target.value })}
              help={readOnly ? undefined : t("detailsHint")}
            />
          </div>
        </fieldset>

        <div className="tf-panel-sec">
          <div className="tf-panel-sec-title">{t("botView")}</div>
          <div className="tf-next" style={{ background: "var(--info-bg)" }}>
            <Icon icon={Bot} />
            <span style={{ color: "var(--text)" }}>{botLine(tour)}</span>
          </div>
        </div>

        {!readOnly && (
          <div className="tf-panel-sec" style={{ marginTop: "auto" }}>
            <LastEdit edit={lastEdit} />
            <Button variant="danger" onClick={() => onDelete(tour.id)} style={{ alignSelf: "flex-start" }}>
              {t("deleteTour")}
            </Button>
          </div>
        )}
      </aside>
    </>
  );
}
