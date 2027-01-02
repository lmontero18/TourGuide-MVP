import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/tourfy";
import LoadingRegion from "./LoadingRegion";
import { SearchBoxSkeleton, SegmentedSkeleton } from "./primitives";

const NAMES = ["w-32", "w-28", "w-40", "w-36", "w-28", "w-32", "w-24", "w-36"];
const TOURS = ["w-36", "w-28", "w-32", "w-40"];

/** La tabla de clientes (mismas columnas y filas que CustomerTable). */
export function CustomerTableSkeleton() {
  const t = useTranslations("dashboard.customers");
  return (
    <LoadingRegion label={t("loading")}>
      <div aria-hidden>
        <Table>
          <thead>
            <tr>
              <th>{t("list.name")}</th>
              <th>{t("list.lastTour")}</th>
              <th className="tf-r">{t("list.bookings")}</th>
              <th className="tf-r">{t("list.lastMessage")}</th>
            </tr>
          </thead>
          <tbody>
            {NAMES.map((name, i) => (
              <tr key={i}>
                <td><Skeleton className={`h-3.5 ${name}`} /></td>
                <td><Skeleton className={`h-3 ${TOURS[i % TOURS.length]}`} /></td>
                <td className="tf-r"><Skeleton className="ml-auto h-3 w-4" /></td>
                <td className="tf-r"><Skeleton className="ml-auto h-3 w-16" /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </LoadingRegion>
  );
}

/** Contenido de /customers debajo del encabezado. */
export default function CustomersSkeleton() {
  return (
    <>
      <div className="tf-toolbar" aria-hidden>
        <SearchBoxSkeleton />
        <SegmentedSkeleton widths={["w-16", "w-28", "w-24"]} />
      </div>
      <CustomerTableSkeleton />
    </>
  );
}
