import { Skeleton } from "@/components/ui/skeleton";
import LoadingRegion from "./LoadingRegion";
import { Line } from "./primitives";

const ROWS = [
  { place: "w-28", tour: "w-40", name: "w-24" },
  { place: "w-36", tour: "w-32", name: "w-28" },
  { place: "w-24", tour: "w-44", name: "w-20" },
  { place: "w-32", tour: "w-36", name: "w-28" },
];

const box = { border: "1px solid var(--border)", background: "var(--surface-2)" } as const;

// Mismo layout que la pantalla Reservas: dia con flechas, tira de la semana,
// resumen y lista de recogidas.
export default function BookingsSkeleton() {
  return (
    <LoadingRegion className="space-y-4">
      <div aria-hidden className="flex flex-wrap items-center gap-2">
        <Skeleton className="size-9 rounded-lg" />
        <div className="flex h-7 min-w-48 items-center justify-center"><Skeleton className="h-4 w-36" /></div>
        <Skeleton className="size-9 rounded-lg" />
        <Skeleton className="ml-auto h-8 w-32 rounded-lg" />
      </div>

      <div aria-hidden className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex flex-col items-center rounded-xl py-2" style={box}>
            <Line w="w-12" line="h-4" bar="h-2.5" />
            <Line w="w-4" line="mt-0.5 h-6" bar="h-4" />
          </div>
        ))}
      </div>

      <Line w="w-40" line="h-4" bar="h-2.5" />

      <ul aria-hidden className="m-0 list-none overflow-hidden rounded-2xl p-0" style={box}>
        {ROWS.map((row, i) => (
          <li
            key={i}
            className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-x-3 px-4 py-3 sm:grid-cols-[56px_minmax(0,1.2fr)_minmax(0,1.4fr)_64px_minmax(0,1fr)_32px]"
            style={i ? { borderTop: "1px solid var(--border)" } : undefined}
          >
            <Line w="w-11" line="h-6" bar="h-4" />
            <Line w={row.place} bar="h-3.5" />
            <Line w={row.tour} bar="h-3" className="hidden sm:flex" />
            <Line w="w-10" bar="h-3" className="hidden sm:flex" />
            <Line w={row.name} bar="h-3" className="hidden sm:flex" />
            <Skeleton className="hidden size-8 rounded-lg sm:block" />
          </li>
        ))}
      </ul>

      <Line w="w-64" line="h-4" bar="h-2.5" />
    </LoadingRegion>
  );
}
