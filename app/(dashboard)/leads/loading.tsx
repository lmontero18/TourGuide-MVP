import { getTranslations } from "next-intl/server";
import PageLoadingShell from "@/components/skeletons/PageLoadingShell";
import LeadsSkeleton from "@/components/skeletons/LeadsSkeleton";
import { ButtonSkeleton } from "@/components/skeletons/primitives";

export default async function Loading() {
  const t = await getTranslations("dashboard.leads");
  return (
    // Exportar a la derecha del encabezado, como la pagina real.
    <PageLoadingShell title={t("title")} description={t("intro")} actions={<ButtonSkeleton w="w-28" />}>
      <LeadsSkeleton />
    </PageLoadingShell>
  );
}
