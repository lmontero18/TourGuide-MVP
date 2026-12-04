import type { CSSProperties } from "react";
import { Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Icon } from "@/components/ui/tourfy";
import { cn } from "@/lib/utils";

// Piezas de los skeletons del panel: mismas clases tf-* y medidas que el
// componente real, con bloques donde va el texto.

// Lineas de texto: el alto de la linea (`lineClassName`) es el line-height del
// texto real, asi el parrafo no empuja lo de abajo al aparecer.
export function TextLines({
  widths,
  lineClassName = "h-5",
  barClassName = "h-3",
  className,
}: {
  widths: string[];
  lineClassName?: string;
  barClassName?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      {widths.map((w, i) => (
        <div key={i} className={cn("flex items-center", lineClassName)}>
          <Skeleton className={cn(barClassName, w)} />
        </div>
      ))}
    </div>
  );
}

// Una linea suelta (por defecto 20 px, como .body / .item-title).
export function Line({ w, line = "h-5", bar = "h-3", className }: { w: string; line?: string; bar?: string; className?: string }) {
  return (
    <div className={cn("flex items-center", line, className)}>
      <Skeleton className={cn(bar, w, "max-w-full")} />
    </div>
  );
}

// Buscador (SearchInput): mismo .tf-input--search con la lupa; el placeholder
// es un bloque.
export function SearchBoxSkeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={cn("tf-input tf-input--search", className)} style={style} aria-hidden>
      <Icon icon={Search} />
      <Skeleton className="h-3 w-40 max-w-[70%]" />
    </div>
  );
}

// Boton (.tf-btn): 36 px de alto (28 px el chico) y el radio del boton.
export function ButtonSkeleton({ w = "w-28", size = "md", className }: { w?: string; size?: "sm" | "md"; className?: string }) {
  return (
    <Skeleton
      className={cn("shrink-0", w, className)}
      style={{ height: size === "sm" ? "var(--control-sm)" : "var(--control-md)", borderRadius: "var(--radius-md)" }}
    />
  );
}

// Selector de opciones (Segmented): el marco real con una opcion por bloque.
export function SegmentedSkeleton({ widths }: { widths: string[] }) {
  return (
    <div className="tf-seg" aria-hidden>
      {widths.map((w, i) => (
        <Skeleton key={i} className={cn("h-7", w)} style={{ borderRadius: "var(--radius-sm)" }} />
      ))}
    </div>
  );
}

// Pestañas subrayadas (Tabs): 40 px de alto, la primera marcada.
export function TabsSkeleton({ widths, withCount, className }: { widths: string[]; withCount?: boolean; className?: string }) {
  return (
    <div className={cn("tf-tabs", className)} aria-hidden>
      {widths.map((w, i) => (
        <span key={i} className="tf-tab" style={{ cursor: "default" }}>
          <Skeleton className={cn("h-3", w)} />
          {withCount && <Skeleton className="h-5 w-6 rounded-full" />}
          {i === 0 && (
            <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-sm" style={{ background: "var(--border-strong)" }} />
          )}
        </span>
      ))}
    </div>
  );
}

// Tarjeta de numero grande (Kpi): etiqueta 16 px, numero 40 px (48 la
// principal) y pie 16 px.
export function KpiSkeleton({
  label = "w-28",
  icon,
  foot = "w-24",
  primary,
}: {
  label?: string;
  icon?: boolean;
  /** null: sin pie */
  foot?: string | null;
  primary?: boolean;
}) {
  return (
    <div className={cn("tf-card tf-kpi", primary && "tf-kpi--primary")} aria-hidden>
      <div className="flex h-4 items-center gap-2">
        {icon && <Skeleton className="size-4 rounded-sm" />}
        <Skeleton className={cn("h-3", label)} />
      </div>
      <div className={cn("flex items-center", primary ? "h-12" : "h-10")}>
        <Skeleton className={cn(primary ? "h-9 w-32" : "h-7 w-16")} />
      </div>
      {foot && <Line w={foot} line="h-4" bar="h-2.5" />}
    </div>
  );
}

// Titulo de tarjeta en mayusculas (.tf-card-title, 16 px).
export function CardTitleSkeleton({ w = "w-28" }: { w?: string }) {
  return <Line w={w} line="h-4" bar="h-2.5" />;
}

// Encabezado de columna de .tf-table (16 px de texto).
export function ThSkeleton({ w = "w-12", className }: { w?: string; className?: string }) {
  return (
    <th className={className}>
      <div className={cn("flex h-4 items-center", className?.includes("tf-r") && "justify-end")}>
        <Skeleton className={cn("h-2.5", w)} />
      </div>
    </th>
  );
}
