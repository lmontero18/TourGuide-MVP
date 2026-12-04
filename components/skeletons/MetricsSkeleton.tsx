import { Skeleton } from "@/components/ui/skeleton";
import LoadingRegion from "./LoadingRegion";
import { CardTitleSkeleton, KpiSkeleton, Line, ThSkeleton } from "./primitives";

// Alturas fijas de las barras (7 dias, periodo por defecto) — sin random para
// que server y cliente rendericen lo mismo.
const BAR_HEIGHTS = ["h-[45%]", "h-[70%]", "h-[35%]", "h-[85%]", "h-[55%]", "h-[25%]", "h-[60%]"];
const FILL = ["w-full", "w-3/4", "w-1/2", "w-1/4"];

// Titulo en mayusculas + bajada (tarjetas de la pestaña Bot, con su mb-4).
function CardHeader({ title = "w-36", sub = "w-52", className = "mb-4" }: { title?: string; sub?: string; className?: string }) {
  return (
    <div className={className}>
      <CardTitleSkeleton w={title} />
      <Line w={sub} line="mt-0.5 h-4" bar="h-2.5" />
    </div>
  );
}

// Fila tipo embudo (.tf-funnel-row): nombre | barra | numero.
function FunnelRows({ columns }: { columns?: string }) {
  return (
    <div className="tf-funnel">
      {FILL.map((fill, i) => (
        <div key={i} className="tf-funnel-row" style={columns ? { gridTemplateColumns: columns } : undefined}>
          <Line w="w-24" line="h-4" bar="h-3" />
          <div className="tf-funnel-track">
            <Skeleton className={`h-full ${fill} rounded-full`} />
          </div>
          <div className="flex h-4 items-center justify-end"><Skeleton className="h-3 w-10" /></div>
        </div>
      ))}
    </div>
  );
}

// Pestaña Negocio (BusinessMetrics): numeros, aviso, embudo + tours, espera + atencion.
function BusinessSkeleton() {
  return (
    <>
      <div className="tf-g4 tf-g4--lead">
        <KpiSkeleton primary icon label="w-24" foot="w-28" />
        <KpiSkeleton label="w-20" foot="w-28" />
        <KpiSkeleton label="w-20" foot="w-28" />
        <KpiSkeleton label="w-24" foot="w-32" />
      </div>

      <div className="tf-alert tf-alert--info">
        <Skeleton className="mt-0.5 size-4 shrink-0 rounded-full" />
        <div className="tf-alert-body">
          <Line w="w-3/4" />
        </div>
      </div>

      <div className="tf-g2">
        <div className="tf-card tf-card-pad">
          <CardTitleSkeleton w="w-32" />
          <FunnelRows />
          <Line w="w-56" line="h-4" bar="h-2.5" />
        </div>
        <div className="tf-card tf-card-pad">
          <CardTitleSkeleton w="w-36" />
          <FunnelRows columns="minmax(0, 1fr) 120px 96px" />
        </div>
      </div>

      <div className="tf-g2">
        <div className="tf-card tf-card-pad" style={{ gap: 12 }}>
          <CardTitleSkeleton w="w-28" />
          <div>
            {["w-28", "w-36", "w-24"].map((w, i) => (
              <div key={i} className="tf-list-row" style={{ padding: "8px 0", justifyContent: "space-between" }}>
                <span className="flex items-center gap-2">
                  <Skeleton className="size-1.5 rounded-full" />
                  <Line w={w} bar="h-3" />
                </span>
                <span className="flex items-center gap-3">
                  <Skeleton className="h-2.5 w-12" />
                  <Skeleton className="h-2.5 w-20" />
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="tf-card tf-card-pad" style={{ gap: 12 }}>
          <CardTitleSkeleton w="w-32" />
          <div className="tf-dl" style={{ gridTemplateColumns: "1fr auto" }}>
            {["w-36", "w-32", "w-40"].map((w, i) => (
              <div key={i} className="contents">
                <Line w={w} bar="h-3" />
                <Line w="w-16" bar="h-3" className="justify-end" />
              </div>
            ))}
          </div>
          <Line w="w-64" line="h-4" bar="h-2.5" />
        </div>
      </div>
    </>
  );
}

// Pestaña Equipo (TeamMetrics): numeros + tabla por persona.
function TeamSkeleton() {
  return (
    <>
      <div className="tf-g4">
        {[0, 1, 2, 3].map((i) => (
          <KpiSkeleton key={i} label="w-28" foot={null} />
        ))}
      </div>
      <div style={{ overflowX: "auto", borderRadius: "var(--radius-xl)" }}>
        <table className="tf-table" style={{ minWidth: 720 }}>
          <thead>
            <tr>
              <ThSkeleton w="w-16" />
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <ThSkeleton key={i} w="w-12" className="tf-r" />
              ))}
            </tr>
          </thead>
          <tbody>
            {["w-28", "w-36", "w-24"].map((w, i) => (
              <tr key={i}>
                <td>
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="size-8 shrink-0 rounded-full" />
                    <div>
                      <Line w={w} bar="h-3" />
                      <Line w="w-12" line="h-4" bar="h-2.5" />
                    </div>
                  </div>
                </td>
                {[0, 1, 2, 3, 4, 5, 6].map((j) => (
                  <td key={j} className="tf-r">
                    <Skeleton className="ml-auto h-3 w-8" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// Pestaña Bot y actividad: 6 numeros, actividad + fuera de horario, uso +
// mensajes y plantillas.
function BotSkeleton() {
  return (
    <>
      <div className="tf-g3">
        {["w-36", "w-28", "w-32", "w-28", "w-32", "w-36"].map((w, i) => (
          <KpiSkeleton key={i} icon label={w} foot={i % 2 === 0 ? "w-24" : null} />
        ))}
      </div>

      <div className="tf-g2">
        {/* Actividad */}
        <div className="tf-card tf-card-pad">
          <CardHeader className="mb-6" />
          <div className="flex h-40 items-end gap-1.5">
            {BAR_HEIGHTS.map((h, i) => (
              <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <Skeleton className={`w-full rounded-b-none rounded-t-md ${h}`} />
                <Skeleton className="h-2.5 w-6" />
              </div>
            ))}
          </div>
        </div>

        {/* Fuera de horario */}
        <div className="tf-card tf-card-pad">
          <CardHeader />
          <div className="mb-4 flex h-9 items-center gap-2">
            <Skeleton className="h-7 w-10" />
            <Skeleton className="h-3 w-24" />
          </div>
          <div className="mt-4 space-y-2">
            {["w-28", "w-24", "w-32"].map((w, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className={`h-2.5 ${w} shrink-0`} />
                <Skeleton className="h-2 flex-1 rounded-full" />
                <Skeleton className="h-2.5 w-6" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="tf-g2">
        {/* Uso del mes */}
        <div className="tf-card tf-card-pad">
          <CardHeader />
          <div className="mb-3 flex h-9 items-center gap-2">
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>

        {/* Mensajes */}
        <div className="tf-card tf-card-pad">
          <CardHeader />
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-2.5 w-20 shrink-0" />
                <Skeleton className="h-3 flex-1 rounded-full" />
                <Skeleton className="h-2.5 w-10" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Plantillas */}
      <div className="tf-card tf-card-pad">
        <CardHeader className="mb-4" title="w-32" sub="w-60" />
        <div className="flex h-9 items-center gap-6">
          <Skeleton className="h-7 w-10" />
          <Skeleton className="h-3 w-64 max-w-full" />
        </div>
      </div>
    </>
  );
}

export type MetricsSkeletonVariant = "business" | "team" | "bot";

/**
 * Contenido de una pestaña de /metrics mientras carga (va dentro de
 * .tf-page-body, como la pestaña real). Por defecto Negocio, la pestaña con
 * la que abre la pagina para admins con plan Pro.
 */
export default function MetricsSkeleton({ variant = "business" }: { variant?: MetricsSkeletonVariant }) {
  return (
    <LoadingRegion className="tf-page-body">
      {variant === "business" ? <BusinessSkeleton /> : variant === "team" ? <TeamSkeleton /> : <BotSkeleton />}
    </LoadingRegion>
  );
}
