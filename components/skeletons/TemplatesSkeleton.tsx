import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/tourfy";
import LoadingRegion from "./LoadingRegion";
import { ButtonSkeleton, Line } from "./primitives";

const ROWS = [
  { name: "w-40", tag: "w-20", lang: "w-14", status: "w-20", sends: "w-6" },
  { name: "w-32", tag: "w-16", lang: "w-16", status: "w-24", sends: "w-24" },
  { name: "w-36", tag: "w-20", lang: "w-14", status: "w-20", sends: "w-6" },
];

/** La tabla de plantillas (mismas columnas y filas de 52 px que templates/page). */
export function TemplateTableSkeleton() {
  const t = useTranslations("dashboard.templates");
  return (
    <LoadingRegion label={t("loading")}>
      <div aria-hidden>
        <Table>
          <thead>
            <tr>
              <th>{t("list.template")}</th>
              <th>{t("list.category")}</th>
              <th>{t("list.language")}</th>
              <th>{t("list.status")}</th>
              <th>{t("list.sends")}</th>
              <th className="tf-r" />
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, i) => (
              <tr key={i}>
                <td><Skeleton className={`h-3.5 ${row.name}`} /></td>
                <td><Skeleton className={`h-5 ${row.tag}`} style={{ borderRadius: "var(--radius-sm)" }} /></td>
                <td><Skeleton className={`h-3 ${row.lang}`} /></td>
                <td><Skeleton className={`h-[22px] ${row.status} rounded-full`} /></td>
                <td><Skeleton className={`h-3 ${row.sends}`} /></td>
                <td className="tf-r">
                  <Skeleton className="ml-auto size-7" style={{ borderRadius: "var(--radius-md)" }} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </LoadingRegion>
  );
}

// Plantillas de arranque: titulo + tag, burbuja de 4 lineas y boton chico.
function StartersSkeleton() {
  return (
    <section aria-hidden style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <Line w="w-48" line="h-6" bar="h-4" />
      <div className="tf-g3">
        {["w-32", "w-28", "w-36"].map((w, i) => (
          <div key={i} className="tf-card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12, borderRadius: "var(--radius-xl)" }}>
            <div className="flex items-center justify-between gap-2">
              <Line w={w} bar="h-3.5" />
              <Skeleton className="h-5 w-16" style={{ borderRadius: "var(--radius-sm)" }} />
            </div>
            <div className="tf-bubble tf-bubble--agent" style={{ borderBottomRightRadius: 4 }}>
              {["w-full", "w-full", "w-11/12", "w-3/5"].map((lw, j) => (
                <Line key={j} w={lw} />
              ))}
            </div>
            <ButtonSkeleton w="w-28" size="sm" />
          </div>
        ))}
      </div>
    </section>
  );
}

// Historial de envios (TemplateHistory): titulo + mes y 4 numeros.
function HistorySkeleton() {
  return (
    <section aria-hidden className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Line w="w-40" bar="h-3.5" />
          <Line w="w-64" line="h-4" bar="h-2.5" />
        </div>
        <Skeleton className="h-9 w-40 rounded-lg" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {["w-16", "w-20", "w-14", "w-16"].map((w, i) => (
          <div key={i} className="tf-card tf-card-pad">
            <Line w={w} line="h-4" bar="h-2.5" />
            <Skeleton className="h-7 w-12" />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Contenido de /templates debajo del encabezado: tabla, plantillas de arranque e historial. */
export default function TemplatesSkeleton() {
  return (
    <>
      <TemplateTableSkeleton />
      <StartersSkeleton />
      <HistorySkeleton />
    </>
  );
}
