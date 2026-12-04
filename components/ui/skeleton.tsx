import { cn } from "@/lib/utils"

// Bloque de carga con un brillo que recorre el bloque (keyframe
// `skeleton-shimmer` en app/globals.css). Colores del design system (tokens de
// .tf-theme), asi sirve en tema oscuro y claro; fuera de .tf-theme usa el gris
// de respaldo. Con prefers-reduced-motion el brillo se oculta.
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        "relative isolate overflow-hidden rounded-md bg-[var(--surface-4,#e2e8f0)]",
        "before:absolute before:inset-0 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-[color-mix(in_oklab,var(--text,#fff)_8%,transparent)] before:to-transparent",
        "before:animate-[skeleton-shimmer_1.6s_ease-in-out_infinite] motion-reduce:before:hidden",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
