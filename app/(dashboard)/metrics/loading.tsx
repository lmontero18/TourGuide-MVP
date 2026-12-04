import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import PageLoadingShell from "@/components/skeletons/PageLoadingShell";
import MetricsSkeleton from "@/components/skeletons/MetricsSkeleton";
import { ButtonSkeleton, TabsSkeleton } from "@/components/skeletons/primitives";

// Como metrics/page para un admin: selector de periodo + Exportar CSV,
// pestañas Negocio / Equipo / Bot y la pestaña Negocio.
export default async function Loading() {
  const t = await getTranslations("dashboard.metrics");
  return (
    <PageLoadingShell
      title={t("title")}
      description={t("subtitle")}
      actions={
        <>
          <Skeleton style={{ width: 200, height: "var(--control-md)", borderRadius: "var(--radius-md)" }} />
          <ButtonSkeleton w="w-32" />
        </>
      }
    >
      <TabsSkeleton widths={["w-14", "w-12", "w-28"]} />
      <MetricsSkeleton variant="business" />
    </PageLoadingShell>
  );
}
