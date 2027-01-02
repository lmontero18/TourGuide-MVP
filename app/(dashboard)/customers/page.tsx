"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Contact, Search } from "lucide-react";
import CustomerDrawer from "@/components/customers/CustomerDrawer";
import CustomerTable from "@/components/customers/CustomerTable";
import { ProLockFor } from "@/components/plans/ProGate";
import { CustomerTableSkeleton } from "@/components/skeletons/CustomersSkeleton";
import { Alert, Button, EmptyState, PageHeader, SearchInput, Segmented } from "@/components/ui/tourfy";
import { useAuth } from "@/hooks/useAuth";
import { useCustomers } from "@/hooks/useCustomers";
import type { Customer, CustomerFilter } from "@/lib/customers";
import { hasFeature, hasProFeature } from "@/lib/features";

// Clientes (flag `customers`, Pro): todos los contactos con chat, no solo los
// leads abiertos. Sin el flag la pantalla no existe; en Starter va el candado.
export default function CustomersPage() {
  const t = useTranslations("dashboard.customers");
  const { featureFlags } = useAuth();
  if (!hasFeature(featureFlags, "customers")) return null;
  if (!hasProFeature(featureFlags, "customers")) {
    return (
      <div className="tf-page">
        <PageHeader title={t("title")} description={t("intro")} />
        <ProLockFor feature="customers" />
      </div>
    );
  }
  return <CustomerList />;
}

const FILTERS: CustomerFilter[] = ["all", "booked", "never"];

function CustomerList() {
  const t = useTranslations("dashboard.customers");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CustomerFilter>("all");
  const [selected, setSelected] = useState<Customer | null>(null);
  const { customers, total, error, loadMore, hasMore, loadingMore } = useCustomers(query, filter);
  const close = useCallback(() => setSelected(null), []);

  // Busca en la DB: espera a que dejen de escribir.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div className="tf-page">
      <PageHeader title={t("title")} description={t("intro")} />

      <div className="tf-toolbar">
        <SearchInput label={t("searchLabel")} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("search")} />
        <Segmented label={t("filter.label")} value={filter} onChange={setFilter} options={FILTERS.map((value) => ({ value, label: t(`filter.${value}`) }))} />
      </div>

      {error && <Alert tone="error" title={t("loadError")} />}
      {!customers && !error && <CustomerTableSkeleton />}
      {customers?.length === 0 &&
        (query || filter !== "all" ? (
          <EmptyState icon={Search} title={t("noMatches")} />
        ) : (
          <EmptyState icon={Contact} title={t("emptyTitle")}>{t("emptySub")}</EmptyState>
        ))}
      {customers && customers.length > 0 && (
        <>
          <CustomerTable customers={customers} selectedId={selected?.id ?? null} onSelect={setSelected} />
          <div className="tf-row" style={{ justifyContent: "space-between" }}>
            <span className="caption tf-num" style={{ color: "var(--text-3)" }}>{t("count", { shown: customers.length, total })}</span>
            {hasMore && <Button size="sm" onClick={loadMore} loading={loadingMore} disabled={loadingMore}>{t("more")}</Button>}
          </div>
        </>
      )}

      {selected && <CustomerDrawer key={selected.id} customer={selected} onClose={close} />}
    </div>
  );
}
