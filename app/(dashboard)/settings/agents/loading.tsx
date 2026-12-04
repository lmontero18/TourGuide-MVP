import { getTranslations } from "next-intl/server";
import PageLoadingShell from "@/components/skeletons/PageLoadingShell";
import AgentsSkeleton from "@/components/skeletons/AgentsSkeleton";
import { ButtonSkeleton } from "@/components/skeletons/primitives";

export default async function Loading() {
  const t = await getTranslations("dashboard.agents");
  return (
    // "Invitar agente" a la derecha del encabezado, como la pagina real.
    <PageLoadingShell title={t("title")} description={t("subtitle")} actions={<ButtonSkeleton w="w-36" />}>
      <AgentsSkeleton />
    </PageLoadingShell>
  );
}
