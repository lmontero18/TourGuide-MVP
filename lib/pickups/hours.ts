import type { DraftColumn, DraftHotel, PickupDraft } from './parseSheet'

// Excel con una columna por hora de salida ("Tour 08:00", "10:00") en vez de
// una por tour, como el de Arenal: la misma hora de recogida sirve para varios
// tours, y cada tour sale solo en algunas de esas horas.

export interface HourColumn {
  key: string
  hour: string // "8:00": asi queda el nombre de la salida
}

// Maximo de salidas por tour (pickup_tours.departures en la DB).
export const MAX_DEPARTURES = 8

const TIME = /(\d{1,2})(?:[:.](\d{2})(?::\d{2})?)?\s*(a\.?\s?m\b\.?|p\.?\s?m\b\.?)?/i
// Lo que puede acompañar a la hora sin que la columna sea de un tour puntual.
const FILLER = new Set(['tour', 'tours', 'salida', 'salidas', 'horario', 'hora', 'horas', 'de', 'las', 'la', 'h', 'hrs', 'departure', 'time', 'at'])

// "Tour 08:00" → "8:00", "2:00 pm" → "14:00". null = la columna no es una hora
// ("CANOPY 8:00" es un tour, "ZIPLINE 7 CABLES" tambien).
export function columnHour(label: string): string | null {
  const match = TIME.exec(label)
  if (!match || (!match[2] && !match[3])) return null
  const rest = label.slice(0, match.index) + ' ' + label.slice(match.index + match[0].length)
  if (rest.toLowerCase().split(/[^\p{L}\p{N}]+/u).some((w) => w && !FILLER.has(w))) return null

  let h = Number(match[1])
  const m = Number(match[2] ?? 0)
  const half = match[3]?.[0].toLowerCase()
  if (half && (h < 1 || h > 12)) return null
  if (half === 'p' && h < 12) h += 12
  if (half === 'a' && h === 12) h = 0
  if (h > 23 || m > 59) return null
  return `${h}:${String(m).padStart(2, '0')}`
}

const minutes = (hour: string) => {
  const [h, m] = hour.split(':').map(Number)
  return h * 60 + m
}

// Las horas del Excel, en orden. null si alguna columna no es una hora sola:
// ahi vale la revision de siempre, una columna por tour.
export function hourColumns(columns: DraftColumn[]): HourColumn[] | null {
  const hours: HourColumn[] = []
  for (const column of columns) {
    const hour = columnHour(column.label)
    if (!hour || column.operator || column.slots.length !== 1 || hours.some((x) => x.hour === hour)) return null
    hours.push({ key: column.key, hour })
  }
  return hours.length ? hours.sort((a, b) => minutes(a.hour) - minutes(b.hour)) : null
}

// Da vuelta el borrador: de una columna por hora a una por tour, con una salida
// por cada hora marcada. `departures` son los nombres de esas salidas.
export function pivotHours(
  draft: PickupDraft,
  hours: HourColumn[],
  picked: { tourId: string; keys: Set<string> }[]
): { draft: PickupDraft; departures: Map<string, string[]> } {
  const tours = picked
    .map(({ tourId, keys }) => ({ tourId, hours: hours.filter((x) => keys.has(x.key)).slice(0, MAX_DEPARTURES) }))
    .filter((tour) => tour.hours.length)

  const turn = (times: DraftHotel['own']) => {
    const next: DraftHotel['own'] = {}
    for (const tour of tours) {
      const row = tour.hours.map((x) => times[x.key]?.[0] ?? null)
      if (row.some(Boolean)) next[tour.tourId] = row
    }
    return next
  }

  return {
    draft: {
      ...draft,
      columns: tours.map((tour) => ({ key: tour.tourId, label: tour.tourId, operator: null, slots: tour.hours.map(() => null) })),
      zones: draft.zones.map((zone) => ({
        ...zone,
        times: turn(zone.times),
        hotels: zone.hotels.map((hotel) => ({ ...hotel, own: turn(hotel.own) })),
      })),
    },
    departures: new Map(tours.map((tour) => [tour.tourId, tour.hours.map((x) => x.hour)])),
  }
}
