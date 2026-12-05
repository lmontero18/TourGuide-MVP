import type { PriceTier } from "@/types";

// Con dos monedas (bot_config.currencies) cada fila del editor es un tipo de
// cliente con un monto por moneda: "Adulto ₡30.000 / $60". En la DB siguen
// siendo PriceTier sueltos (uno por moneda, mismo label, seguidos), asi el
// bot, el webhook y lo viejo no cambian.
export interface PriceRow {
  label: string;
  amounts: Record<string, number>; // moneda -> monto (NaN = vacio)
}

// Agrupa tiers seguidos con el mismo label y monedas distintas. Un tier en una
// moneda que no es de la agencia queda en su propia fila (se muestra suelta).
export function toRows(prices: PriceTier[], currencies: string[]): PriceRow[] {
  const rows: PriceRow[] = [];
  for (const p of prices) {
    const label = p.label ?? "";
    const prev = rows.at(-1);
    const fits =
      prev &&
      prev.label.trim().toLowerCase() === label.trim().toLowerCase() &&
      !(p.currency in prev.amounts) &&
      currencies.includes(p.currency) &&
      Object.keys(prev.amounts).every((c) => currencies.includes(c));
    if (fits) prev.amounts[p.currency] = p.amount;
    else rows.push({ label, amounts: { [p.currency]: p.amount } });
  }
  return rows;
}

// Vuelta a PriceTier: monedas de la agencia primero, en su orden. Los montos
// vacios se mantienen (NaN) para que la fila no desaparezca mientras se
// escribe; el guardado los filtra.
export function fromRows(rows: PriceRow[], currencies: string[]): PriceTier[] {
  return rows.flatMap((row) => {
    const order = [...currencies.filter((c) => c in row.amounts), ...Object.keys(row.amounts).filter((c) => !currencies.includes(c))];
    return order.map((currency) => ({ label: row.label || undefined, amount: row.amounts[currency], currency }));
  });
}

// Fila "de la agencia": solo tiene monedas configuradas (se edita con una
// casilla por moneda). Las otras se editan como antes (monto + moneda).
export function isOrgRow(row: PriceRow, currencies: string[]): boolean {
  return currencies.length > 1 && Object.keys(row.amounts).every((c) => currencies.includes(c));
}
