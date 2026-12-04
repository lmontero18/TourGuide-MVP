import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/tourfy";
import LoadingRegion from "./LoadingRegion";
import { Line, SearchBoxSkeleton } from "./primitives";

const ROWS = [
  { name: "w-32", email: "w-44", role: "w-14" },
  { name: "w-28", email: "w-40", role: "w-16" },
  { name: "w-36", email: "w-48", role: "w-16" },
];

// Tabla de agentes (AgentRow): persona | rol | chats | respuesta | ultimo uso | menu.
function AgentTableSkeleton() {
  const t = useTranslations("dashboard.agents");
  return (
    <div aria-hidden>
      <Table>
        <thead>
          <tr>
            <th>{t("col.person")}</th>
            <th className="tf-col-sm">{t("col.role")}</th>
            <th className="tf-r tf-col-opt tf-col-md">{t("col.chats")}</th>
            <th className="tf-r tf-col-opt tf-col-md">{t("col.response")}</th>
            <th className="tf-col-opt">{t("col.lastUsed")}</th>
            <th className="tf-r" />
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row, i) => (
            <tr key={i}>
              <td>
                <div className="flex items-center gap-3">
                  <Skeleton className="size-8 shrink-0 rounded-full" />
                  <div className="flex min-w-0 flex-col">
                    <Line w={row.name} bar="h-3.5" />
                    <Line w={row.email} line="h-4" bar="h-2.5" />
                  </div>
                </div>
              </td>
              <td className="tf-col-sm"><Skeleton className={`h-[22px] ${row.role} rounded-full`} /></td>
              <td className="tf-r tf-col-opt tf-col-md"><Skeleton className="ml-auto h-3 w-5" /></td>
              <td className="tf-r tf-col-opt tf-col-md"><Skeleton className="ml-auto h-3 w-12" /></td>
              <td className="tf-col-opt"><Skeleton className="h-3 w-16" /></td>
              <td className="tf-r">
                {i > 0 && <Skeleton className="ml-auto size-7" style={{ borderRadius: "var(--radius-md)" }} />}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

// Avisos del equipo (TeamNotifications): encabezado, filas con switch y ayuda.
function NotificationRowsSkeleton() {
  return (
    <div aria-hidden>
      <div className="flex items-end justify-between gap-4 px-5 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
        <div>
          <Line w="w-40" line="h-6" bar="h-4" />
          <Line w="w-56" line="mt-0.5 h-4" bar="h-2.5" />
        </div>
        <Skeleton className="h-2.5 w-16" />
      </div>
      {ROWS.map((row, i) => (
        <div key={i} className="tf-list-row" style={{ justifyContent: "space-between" }}>
          <div className="min-w-0">
            <Line w={row.name} bar="h-3.5" />
            <Line w={row.email} line="h-4" bar="h-2.5" />
          </div>
          <Skeleton className="h-6 w-10 shrink-0 rounded-full" />
        </div>
      ))}
      <div className="px-5 py-3" style={{ borderTop: "1px solid var(--border)" }}>
        <Line w="w-full" line="h-4" bar="h-2.5" />
        <Line w="w-1/2" line="h-4" bar="h-2.5" />
      </div>
    </div>
  );
}

/**
 * Filas de agentes mientras cargan. `table`: la tabla de /settings/agents;
 * `notifications`: el contenido de la tarjeta de Avisos del equipo.
 */
export function AgentRowsSkeleton({ variant = "table" }: { variant?: "table" | "notifications" }) {
  const t = useTranslations("dashboard.agents");
  return (
    <LoadingRegion label={t("loading")}>
      {variant === "table" ? <AgentTableSkeleton /> : <NotificationRowsSkeleton />}
    </LoadingRegion>
  );
}

/** Contenido de /settings/agents debajo del encabezado: tabla + columna de roles. */
export default function AgentsSkeleton() {
  return (
    <div className="tf-side-layout">
      <section style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
        <div aria-hidden style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Line w="w-52" />
          <SearchBoxSkeleton style={{ maxWidth: 260 }} />
        </div>
        <AgentRowsSkeleton />
      </section>

      <aside
        aria-hidden
        className="tf-card tf-hide-sm"
        style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16, borderRadius: "var(--radius-xl)" }}
      >
        <Line w="w-16" line="h-4" bar="h-2.5" />
        {["w-20", "w-16"].map((chip, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
            <Skeleton className={`h-[22px] ${chip} rounded-full`} />
            <div className="w-full">
              <Line w="w-full" />
              <Line w="w-full" />
              <Line w="w-2/3" />
            </div>
          </div>
        ))}
      </aside>
    </div>
  );
}
