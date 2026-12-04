"use client";

import { useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";

// Cierra un menu o popover al hacer clic afuera o con Esc.
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}

// Menu de una fila de tabla: la tabla recorta lo que sale de ella
// (overflow), asi que el menu va con position fixed debajo del boton,
// alineado a su borde derecho. Se cierra al hacer scroll o cambiar el tamaño.
export function useRowMenuStyle(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  close: () => void
): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties>();
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setStyle({ position: "fixed", top: r.bottom + 4, right: window.innerWidth - r.right, left: "auto", textAlign: "left" });
  }, [ref, open]);
  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);
  return open ? style : undefined;
}
