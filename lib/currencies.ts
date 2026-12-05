// Monedas que se ofrecen al cargar precios y en Configuracion > Bot > Monedas.
export const CURRENCIES = ["USD", "CRC", "NIO", "MXN", "PEN", "COP", "GTQ", "EUR"] as const;

const SYMBOLS: Record<string, string> = { USD: "$", CRC: "₡", NIO: "C$", MXN: "$", PEN: "S/", COP: "$", GTQ: "Q", EUR: "€" };

export function currencySymbol(code: string): string {
  return SYMBOLS[code] ?? code;
}

// bot_config.currencies: [principal, segunda?]. Sin configurar: ninguna (el
// editor de precios queda con una moneda por fila, como siempre).
export function orgCurrencies(config: { currencies?: string[] } | null | undefined): string[] {
  return (config?.currencies ?? []).filter(Boolean).slice(0, 2);
}
