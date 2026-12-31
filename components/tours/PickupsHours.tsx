"use client";

import { useTranslations } from "next-intl";
import type { Tour } from "@/types";
import { MAX_DEPARTURES, type HourColumn } from "@/lib/pickups/hours";

interface PickupsHoursProps {
  hours: HourColumn[];
  tours: Tour[];
  picked: Record<string, Set<string>>;
  onChange: (tourId: string, keys: Set<string>) => void;
}

// Excel con una columna por hora de salida: que tours salen en cada una. Un
// tour puede ir en varias horas y una hora puede tener varios tours.
export default function PickupsHours({ hours, tours, picked, onChange }: PickupsHoursProps) {
  const ti = useTranslations("dashboard.tours.pickups.import");

  const toggle = (tourId: string, key: string) => {
    const next = new Set(picked[tourId]);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange(tourId, next);
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-3">
        <h3 className="text-sm font-bold text-navy-900">{ti("hoursTitle")}</h3>
        <p className="mt-0.5 text-xs text-slate-500">{ti("hoursHint")}</p>
      </div>
      <div className="max-h-[640px] overflow-auto">
        <table className="w-full text-[13px]">
          <thead className="sticky top-0 z-10 bg-white">
            <tr className="text-xs text-slate-500">
              <th scope="col" className="px-5 py-2 text-left font-medium">{ti("colTour")}</th>
              {hours.map((x) => (
                <th key={x.key} scope="col" className="w-14 px-1 py-2 text-center font-semibold tabular-nums text-navy-900">{x.hour}</th>
              ))}
              <th scope="col" className="w-20 px-3 py-2"><span className="sr-only">{ti("hoursAll")}</span></th>
            </tr>
          </thead>
          <tbody>
            {tours.map((tour) => {
              const keys = picked[tour.id] ?? new Set<string>();
              const full = keys.size >= MAX_DEPARTURES;
              return (
                <tr key={tour.id} className={`border-t border-slate-100 ${keys.size ? "bg-slate-50" : ""}`}>
                  <th scope="row" className="px-5 py-1 text-left font-medium text-navy-900">{tour.name}</th>
                  {hours.map((x) => (
                    <td key={x.key} className="p-0 text-center">
                      <label className="flex h-10 cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          checked={keys.has(x.key)}
                          disabled={full && !keys.has(x.key)}
                          onChange={() => toggle(tour.id, x.key)}
                          aria-label={ti("hourFor", { tour: tour.name, hour: x.hour })}
                          className="h-[18px] w-[18px] cursor-pointer accent-navy-900"
                        />
                      </label>
                    </td>
                  ))}
                  <td className="px-3 py-1 text-right">
                    <button
                      onClick={() => onChange(tour.id, new Set(keys.size ? [] : hours.slice(0, MAX_DEPARTURES).map((x) => x.key)))}
                      aria-label={`${keys.size ? ti("hoursNone") : ti("hoursAll")}: ${tour.name}`}
                      className="h-8 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      {keys.size ? ti("hoursNone") : ti("hoursAll")}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
