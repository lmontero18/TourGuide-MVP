import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface ThemeImageProps {
  /** Version noche (tema oscuro) */
  dark: string;
  /** Version dia (tema claro) */
  light: string;
  /** "" si es decorativa */
  altDark?: string;
  altLight?: string;
  sizes: string;
  /** Imagen principal (hero): la version oscura (tema por defecto) carga primero */
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
}

// Imagen de fondo que cambia con el tema: renderiza las dos (fill) y el CSS
// muestra la del tema activo (landing.css). La que no se ve es lazy y con
// display:none, asi que no se descarga.
export function ThemeImage({ dark, light, altDark = "", altLight, sizes, priority, className, style }: ThemeImageProps) {
  const decorative = altDark === "";
  return (
    <>
      <Image
        src={dark}
        alt={altDark}
        aria-hidden={decorative || undefined}
        fill
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        className={cn("lp-img-dark", className)}
        style={style}
      />
      <Image
        src={light}
        alt={altLight ?? altDark}
        aria-hidden={decorative || undefined}
        fill
        sizes={sizes}
        loading="lazy"
        className={cn("lp-img-light", className)}
        style={style}
      />
    </>
  );
}
