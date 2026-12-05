"use client";

import { useLocale } from "next-intl";
import { countryFlag, countryName } from "@/lib/phone/country";
import type { CountryStat } from "@/hooks/useCountryMetrics";
import TourDemand from "./TourDemand";

// De donde son los clientes: misma barra que "Tours mas pedidos" (largo =
// consultas, lleno = reservas), con bandera y nombre del pais.
export default function CountryDemand({ countries, unknownLabel }: { countries: CountryStat[]; unknownLabel: string }) {
  const locale = useLocale();
  const rows = countries.map((c) => ({
    name: c.country ? `${countryFlag(c.country)} ${countryName(c.country, locale)}` : unknownLabel,
    leads: c.leads,
    sales: c.sales,
  }));
  return <TourDemand tours={rows} ns="countries" />;
}
