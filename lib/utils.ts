import { type ClassValue, clsx } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

// Pasar el idioma actual (useLocale / getLocale) para no mezclar formatos.
export function formatDate(date: string | Date, locale: string = 'es') {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))
}

export function formatPhone(phone: string) {
  // E.164 to readable format
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.length === 12 && cleaned.startsWith('52')) {
    // Mexican number: +52 55 1234 5678
    return `+${cleaned.slice(0, 2)} ${cleaned.slice(2, 4)} ${cleaned.slice(4, 8)} ${cleaned.slice(8)}`
  }
  if (cleaned.length === 11 && cleaned.startsWith('506')) {
    // Costa Rica: +506 8598 0215
    return `+506 ${cleaned.slice(3, 7)} ${cleaned.slice(7)}`
  }
  // Fallback: just add +
  return `+${cleaned}`
}
