import { Skeleton } from "@/components/ui/skeleton";
import LoadingRegion from "@/components/skeletons/LoadingRegion";

const ROWS = [
  { name: "w-28", preview: "w-48", chips: ["w-24", "w-16"] },
  { name: "w-36", preview: "w-40", chips: ["w-14"] },
  { name: "w-24", preview: "w-52", chips: ["w-24", "w-20"] },
  { name: "w-32", preview: "w-36", chips: ["w-16"] },
  { name: "w-40", preview: "w-44", chips: ["w-20", "w-14"] },
  { name: "w-28", preview: "w-48", chips: ["w-14"] },
  { name: "w-36", preview: "w-32", chips: ["w-24"] },
  { name: "w-24", preview: "w-40", chips: ["w-16", "w-16"] },
];

/**
 * Filas de la bandeja mientras carga: mismo .tf-inbox-item que InboxList
 * (avatar de 36, nombre + hora, vista previa y etiquetas). Va dentro de la
 * lista con scroll, debajo del titulo, los filtros y el buscador.
 */
export default function ConversationListSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-0.5">
      {ROWS.map((row, i) => (
        <div key={i} className="tf-inbox-item" aria-hidden>
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex h-5 items-center gap-2">
              <Skeleton className={`h-3.5 ${row.name} max-w-full`} />
              <Skeleton className="ml-auto h-2.5 w-9 shrink-0" />
            </div>
            <div className="flex h-5 items-center">
              <Skeleton className={`h-3 ${row.preview} max-w-full`} />
            </div>
            <div className="flex gap-2">
              {row.chips.map((w, j) => (
                <Skeleton key={j} className={`h-[22px] ${w} rounded-full`} />
              ))}
            </div>
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}
