import { getTranslations } from "next-intl/server";
import PageLoadingShell from "@/components/skeletons/PageLoadingShell";
import ToursSkeleton from "@/components/tours/ToursSkeleton";

// Igual que tours/page mientras carga la org: encabezado sin acciones (dependen
// del rol) y el skeleton de pestañas + tabla.
export default async function Loading() {
  const t = await getTranslations("dashboard.tours");
  return (
    <PageLoadingShell title={t("title")} description={t("subtitle")}>
      <ToursSkeleton />
    </PageLoadingShell>
  );
}
