// Lo que comparten los campos de monto (ficha del cliente y aviso del chat).
export const CURRENCIES = ["USD", "NIO", "CRC", "MXN", "PEN", "COP", "GTQ", "EUR"];

export const numericOnly = (v: string) => v.replace(/[^\d.,]/g, "");

// null = vacio · NaN = no es un monto valido.
export function toNumber(raw: string): number | null {
  if (!raw.trim()) return null;
  const n = Number(raw.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}
