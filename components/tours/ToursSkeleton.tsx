import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/tourfy";
import LoadingRegion from "@/components/skeletons/LoadingRegion";
import { Line, SearchBoxSkeleton, TabsSkeleton } from "@/components/skeletons/primitives";

const ROWS: { name: string; info: string; type: string | null; price: string }[] = [
  { name: "w-44", info: "w-64", type: "w-16", price: "w-16" },
  { name: "w-36", info: "w-52", type: "w-20", price: "w-14" },
  { name: "w-52", info: "w-56", type: "w-14", price: "w-16" },
  { name: "w-32", info: "w-40", type: null, price: "w-12" },
  { name: "w-40", info: "w-60", type: "w-16", price: "w-16" },
  { name: "w-28", info: "w-36", type: "w-20", price: "w-14" },
];

/**
 * "Lo que sabe tu bot" mientras carga, debajo del encabezado: pestañas,
 * buscador y la tabla de ToursTable (mismas columnas y alto de fila).
 */
export default function ToursSkeleton() {
  const t = useTranslations("dashboard.tours");
  return (
    <LoadingRegion className="tf-page-body">
      <TabsSkeleton widths={["w-12", "w-24", "w-28"]} withCount />

      <div className="tf-toolbar" aria-hidden>
        <SearchBoxSkeleton style={{ maxWidth: 420 }} />
      </div>

      <div aria-hidden>
        <Table>
          <thead>
            <tr>
              <th>{t("colTour")}</th>
              <th className="tf-hide-sm">{t("colType")}</th>
              <th>{t("colPrice")}</th>
              <th className="tf-r" />
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, i) => (
              <tr key={i}>
                <td style={{ whiteSpace: "normal", paddingTop: 12, paddingBottom: 12 }}>
                  <div className="flex flex-col gap-0.5">
                    <Line w={row.name} bar="h-3.5" />
                    <Line w={row.info} line="h-4" bar="h-2.5" />
                  </div>
                </td>
                <td className="tf-hide-sm">
                  {row.type && <Skeleton className={`h-5 ${row.type}`} style={{ borderRadius: "var(--radius-sm)" }} />}
                </td>
                <td>
                  <Line w={row.price} bar="h-3" />
                  <Line w="w-12" line="h-4" bar="h-2.5" />
                </td>
                <td className="tf-r">
                  <Skeleton className="ml-auto size-7" style={{ borderRadius: "var(--radius-md)" }} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <Line w="w-72" line="h-4" bar="h-2.5" />
    </LoadingRegion>
  );
}
