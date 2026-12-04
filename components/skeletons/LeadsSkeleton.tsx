import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { STAGES, STAGE_COLOR } from "@/components/leads/leadMeta";
import LoadingRegion from "./LoadingRegion";
import { ButtonSkeleton, KpiSkeleton, Line, SearchBoxSkeleton, SegmentedSkeleton } from "./primitives";

// Tarjetas por columna del embudo (nuevo → perdido), para que no se vea vacio.
const CARDS_PER_STAGE = [3, 2, 2, 1, 1];
const NAME_WIDTHS = ["w-28", "w-36", "w-24"];
const SUB_WIDTHS = ["w-32", "w-40", "w-28"];

// Misma tarjeta que LeadCard (.tf-card .tf-lead): nombre + tour, etiqueta,
// datos del viaje y pie con la hora.
function LeadCardSkeleton({ index }: { index: number }) {
  return (
    <div className="tf-card tf-lead" style={{ width: "auto", minWidth: 0, cursor: "default" }} aria-hidden>
      <div className="flex min-w-0 flex-col gap-0.5">
        <Line w={NAME_WIDTHS[index % NAME_WIDTHS.length]} bar="h-3.5" />
        <Line w={SUB_WIDTHS[index % SUB_WIDTHS.length]} line="h-4" bar="h-2.5" />
      </div>
      <div className="tf-row">
        <Skeleton className="h-[22px] w-16 rounded-full" />
      </div>
      <div className="tf-meta">
        <Line w="w-14" line="h-4" bar="h-2.5" />
        <Line w="w-12" line="h-4" bar="h-2.5" />
      </div>
      <div className="tf-lead-foot">
        <span />
        <Line w="w-10" line="h-4" bar="h-2.5" />
      </div>
    </div>
  );
}

/** Solo el embudo de 5 columnas (mismo .tf-board y KanbanColumn que LeadBoard). */
export function LeadBoardSkeleton() {
  const t = useTranslations("dashboard.leads");
  return (
    <LoadingRegion label={t("loading")} className="tf-board">
      {STAGES.map((stage, s) => (
        <div key={stage} className="tf-board-col" aria-hidden>
          <section className="tf-col" style={{ minWidth: 0 }}>
            <div className="tf-col-bar" style={{ background: STAGE_COLOR[stage] }} />
            <div className="tf-col-head">
              <Line w="w-20" line="h-4" bar="h-3" />
              <Skeleton className="h-5 w-5 rounded-full" />
            </div>
            {Array.from({ length: CARDS_PER_STAGE[s] }).map((_, i) => (
              <LeadCardSkeleton key={i} index={s + i} />
            ))}
          </section>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Contenido de /leads debajo del encabezado: numeros, barra de filtros y embudo. */
export default function LeadsSkeleton() {
  return (
    <>
      <div className="tf-g4" aria-hidden>
        <KpiSkeleton icon label="w-32" />
        <KpiSkeleton label="w-28" />
        <KpiSkeleton label="w-24" foot={null} />
        <KpiSkeleton icon label="w-28" foot={null} />
      </div>

      <div className="tf-toolbar" aria-hidden>
        <SearchBoxSkeleton />
        <SegmentedSkeleton widths={["w-20", "w-16"]} />
        <ButtonSkeleton w="w-24" />
        <ButtonSkeleton w="w-24" />
      </div>

      <LeadBoardSkeleton />
    </>
  );
}
