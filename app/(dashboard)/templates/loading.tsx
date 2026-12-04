import { getTranslations } from "next-intl/server";
import PageLoadingShell from "@/components/skeletons/PageLoadingShell";
import TemplatesSkeleton from "@/components/skeletons/TemplatesSkeleton";
import { ButtonSkeleton } from "@/components/skeletons/primitives";

export default async function Loading() {
  const t = await getTranslations("dashboard.templates");
  return (
    // "Nueva plantilla" a la derecha del encabezado, como la pagina real.
    <PageLoadingShell title={t("title")} description={t("intro")} actions={<ButtonSkeleton w="w-36" />}>
      <TemplatesSkeleton />
    </PageLoadingShell>
  );
}
