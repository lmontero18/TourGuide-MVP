"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { Tour } from "@/types";
import { reviewReasons } from "@/lib/tours/review";
import { ChevronRight, CircleCheck, Plus } from "lucide-react";
import { Alert, Button, Icon, SearchInput, Segmented, Table, Tag, Tr } from "@/components/ui/tourfy";

interface ToursTableProps {
  tours: Tour[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  // Sin onAdd (agentes, solo lectura) no se muestra "Agregar tour".
  onAdd?: () => void;
}

function PriceCell({ tour, onAdd }: { tour: Tour; onAdd?: () => void }) {
  const t = useTranslations("dashboard.tours");
  const prices = (tour.prices ?? []).filter((p) => Number.isFinite(p.amount));
  if (!prices.length)
    return onAdd ? (
      <Button
        size="sm"
        icon={Plus}
        onClick={(e) => {
          e.stopPropagation();
          onAdd();
        }}
      >
        {t("addPrice")}
      </Button>
    ) : (
      <span className="caption" style={{ color: "var(--warning-text)" }}>{t("noPrice")}</span>
    );
  const first = prices[0];
  return (
    <span style={{ display: "flex", flexDirection: "column" }}>
      <span className="tf-num" style={{ color: "var(--text)", fontWeight: 500 }}>
        {first.amount} {first.currency}
      </span>
      <span className="caption" style={{ color: "var(--text-3)" }}>
        {prices.length > 1 ? t("morePrices", { count: prices.length - 1 }) : first.label || "\u00a0"}
      </span>
    </span>
  );
}

// Tabla de tours (04-Tours): buscar, filtrar por tipo y abrir el detalle.
export default function ToursTable({ tours, selectedId, onSelect, onAdd }: ToursTableProps) {
  const t = useTranslations("dashboard.tours");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("");
  const [onlyPending, setOnlyPending] = useState(false);
  const canEdit = !!onAdd;

  const categories = useMemo(
    () => [...new Set(tours.map((tour) => tour.category?.trim()).filter((c): c is string => !!c))],
    [tours]
  );

  // Lo pendiente de revisar va arriba; al completarlo baja con los demas.
  const reasons = useMemo(() => new Map(tours.map((tour) => [tour.id, reviewReasons(tour)])), [tours]);
  const pending = useMemo(() => tours.filter((tour) => tour.name.trim() && reasons.get(tour.id)?.length), [tours, reasons]);
  const counts = useMemo(() => {
    const c = { lowConfidence: 0, noPrice: 0, noDetails: 0 };
    for (const tour of pending) for (const r of reasons.get(tour.id) ?? []) c[r]++;
    return c;
  }, [pending, reasons]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = tours.filter(
      (tour) =>
        (!category || tour.category === category) &&
        (!onlyPending || (reasons.get(tour.id)?.length ?? 0) > 0) &&
        (!q || tour.name.toLowerCase().includes(q) || tour.info.toLowerCase().includes(q))
    );
    const isPending = (tour: Tour) => ((reasons.get(tour.id)?.length ?? 0) > 0 ? 0 : 1);
    return filtered.map((tour, i) => ({ tour, i })).sort((a, b) => isPending(a.tour) - isPending(b.tour) || a.i - b.i).map((x) => x.tour);
  }, [tours, query, category, onlyPending, reasons]);

  const noPriceNames = pending.filter((tour) => reasons.get(tour.id)?.includes("noPrice")).map((tour) => tour.name);

  return (
    <>
      {pending.length > 0 ? (
        <Alert
          tone="warning"
          title={counts.noPrice && counts.noPrice === pending.length ? t("noPriceTitle", { count: counts.noPrice }) : t("pendingTitle", { count: pending.length })}
          actions={
            <Button size="sm" onClick={() => setOnlyPending((v) => !v)} aria-pressed={onlyPending}>
              {onlyPending ? t("showAll") : counts.noPrice === pending.length && canEdit ? t("addPrices") : t("showPending")}
            </Button>
          }
        >
          {counts.noPrice && counts.noPrice === pending.length
            ? t("noPriceText", { names: noPriceNames.slice(0, 3).join(", "), count: noPriceNames.length })
            : [
                counts.noPrice && t("pendingNoPrice", { count: counts.noPrice }),
                counts.lowConfidence && t("pendingLowConfidence", { count: counts.lowConfidence }),
                counts.noDetails && t("pendingNoDetails", { count: counts.noDetails }),
              ]
                .filter(Boolean)
                .join(" · ")}
        </Alert>
      ) : (
        tours.some((tour) => tour.name.trim()) && (
          <p className="caption" style={{ margin: 0, display: "flex", alignItems: "center", gap: 6, color: "var(--success-text)" }}>
            <Icon icon={CircleCheck} small />
            {t("allReviewed")}
          </p>
        )
      )}

      <div className="tf-toolbar">
        <SearchInput label={t("searchLabel")} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchLabel")} style={{ maxWidth: 420 }} />
        {categories.length > 1 && (
          <Segmented
            label={t("typeFilter")}
            value={category}
            onChange={setCategory}
            options={[{ value: "", label: t("all") }, ...categories.map((c) => ({ value: c, label: c }))]}
          />
        )}
      </div>

      {rows.length === 0 ? (
        <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{tours.length === 0 ? t("emptyTours") : t("noMatch")}</p>
      ) : (
        <Table>
          <thead>
            <tr>
              <th>{t("colTour")}</th>
              <th className="tf-hide-sm">{t("colType")}</th>
              <th>{t("colPrice")}</th>
              <th className="tf-r"><span className="tf-sr">{t("open")}</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((tour) => (
              <Tr key={tour.id} onOpen={() => onSelect(tour.id)} selected={selectedId === tour.id}>
                <td className="tf-strong" style={{ whiteSpace: "normal", paddingTop: 12, paddingBottom: 12 }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <span className="tf-row" style={{ gap: 6 }}>
                      <span className="item-title" style={{ color: "var(--text)" }}>{tour.name || t("untitled")}</span>
                      {reasons.get(tour.id)?.includes("lowConfidence") && <Tag>{t("review")}</Tag>}
                      {reasons.get(tour.id)?.includes("noDetails") && <Tag>{t("noDetailsBadge")}</Tag>}
                    </span>
                    {tour.info && (
                      <span className="caption line-clamp-1" style={{ color: "var(--text-2)" }}>{tour.info}</span>
                    )}
                  </div>
                </td>
                <td className="tf-hide-sm">{tour.category && <Tag>{tour.category}</Tag>}</td>
                <td>
                  <PriceCell tour={tour} onAdd={canEdit ? () => onSelect(tour.id) : undefined} />
                </td>
                <td className="tf-r">
                  <Button variant="ghost" size="sm" iconOnly icon={ChevronRight} aria-label={t("openTour", { name: tour.name || t("untitled") })} tabIndex={-1} />
                </td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}
      <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{t("listHint")}</p>
    </>
  );
}
