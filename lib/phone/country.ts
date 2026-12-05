import { parsePhoneNumberFromString } from "libphonenumber-js/min";

// Pais del cliente sacado del codigo del numero (+506 Costa Rica, +1 EE. UU. o
// Canada segun el codigo de area...). Es el pais de la linea, no la
// nacionalidad: un turista con chip tico sale como Costa Rica.
export function phoneCountry(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/[^\d+]/g, "");
  if (!digits) return null;
  return parsePhoneNumberFromString(digits.startsWith("+") ? digits : `+${digits}`)?.country ?? null;
}

// "CR" -> 🇨🇷
export function countryFlag(iso: string): string {
  return iso.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

const names = new Map<string, Intl.DisplayNames>();
// "CR" -> "Costa Rica" / "US" -> "Estados Unidos" en el idioma del panel.
export function countryName(iso: string, locale: string): string {
  let dn = names.get(locale);
  if (!dn) {
    dn = new Intl.DisplayNames([locale], { type: "region" });
    names.set(locale, dn);
  }
  return dn.of(iso) ?? iso;
}
