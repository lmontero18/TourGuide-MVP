import { getTranslations } from "next-intl/server";
import PageLoadingShell from "@/components/skeletons/PageLoadingShell";
import CustomersSkeleton from "@/components/skeletons/CustomersSkeleton";

export default async function Loading() {
  const t = await getTranslations("dashboard.customers");
  return (
    <PageLoadingShell title={t("title")} description={t("intro")}>
      <CustomersSkeleton />
    </PageLoadingShell>
  );
}
