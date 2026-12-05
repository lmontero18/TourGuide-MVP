"use client";

import { useLocale } from "next-intl";
import { countryFlag, countryName, phoneCountry } from "@/lib/phone/country";

// Bandera del pais del numero, con el nombre al pasar el mouse.
export default function CountryFlag({ phone, withName = false }: { phone: string | null | undefined; withName?: boolean }) {
  const locale = useLocale();
  const iso = phoneCountry(phone);
  if (!iso) return null;
  const name = countryName(iso, locale);
  return (
    <span title={name} aria-label={name} role="img" style={{ marginLeft: withName ? 0 : 6, fontWeight: 400 }}>
      {countryFlag(iso)}
      {withName && <span style={{ marginLeft: 6 }}>{name}</span>}
    </span>
  );
}
