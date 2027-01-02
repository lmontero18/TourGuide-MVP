"use client";

import { RefreshCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import CountryFlag from "@/components/conversations/CountryFlag";
import { timeAgo } from "@/components/leads/leadMeta";
import { Chip, Table, Tr } from "@/components/ui/tourfy";
import { isReturning, type Customer } from "@/lib/customers";
import { cleanText } from "@/lib/leads/emptyValue";
import { formatPhone } from "@/lib/utils";

// Nombre para mostrar: el de WhatsApp o, si no tiene, el telefono.
export function useCustomerName() {
  const t = useTranslations("dashboard.leads");
  return (c: Pick<Customer, "name" | "phone">) => c.name?.trim() || (c.phone ? formatPhone(c.phone) : t("unknownContact"));
}

// "Recurrente": lo pone Tourfy, nadie lo marca a mano.
export function ReturningChip() {
  const t = useTranslations("dashboard");
  return (
    <span title={t("customers.returningHint")} style={{ display: "inline-flex" }}>
      <Chip tone="negocio" icon={RefreshCw}>{t("leads.recurrent")}</Chip>
    </span>
  );
}

interface CustomerTableProps {
  customers: Customer[];
  selectedId: string | null;
  onSelect: (customer: Customer) => void;
}

export default function CustomerTable({ customers, selectedId, onSelect }: CustomerTableProps) {
  const t = useTranslations("dashboard.customers.list");
  const locale = useLocale();
  const nameOf = useCustomerName();
  return (
    <Table>
      <thead>
        <tr>
          <th>{t("name")}</th>
          <th>{t("lastTour")}</th>
          <th className="tf-r">{t("bookings")}</th>
          <th className="tf-r">{t("lastMessage")}</th>
        </tr>
      </thead>
      <tbody>
        {customers.map((c) => (
          <Tr key={c.id} onOpen={() => onSelect(c)} selected={c.id === selectedId}>
            <td style={{ fontWeight: 500 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" }}>
                <span style={{ maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis" }}>{nameOf(c)}</span>
                <CountryFlag phone={c.phone} />
                {isReturning(c) && <ReturningChip />}
              </span>
            </td>
            <td style={{ color: "var(--text-2)" }}>{cleanText(c.last_tour) ?? "—"}</td>
            <td className="tf-r tf-num">{c.booked || "—"}</td>
            <td className="tf-r tf-num" style={{ color: "var(--text-3)", whiteSpace: "nowrap" }}>
              {c.last_message_at ? timeAgo(c.last_message_at, locale) : "—"}
            </td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
