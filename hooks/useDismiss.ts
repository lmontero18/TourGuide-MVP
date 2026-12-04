"use client";

import { useCallback, useEffect, useState, type CSSProperties, type RefObject } from "react";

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

// Posicion fija de un menu o popover, medida al abrirlo (place() en el
// onClick). La tabla y el menu lateral recortan lo que sale de ellos
// (overflow), asi que estos menus van con position fixed.
//  - "below-right": debajo del boton, alineado a su borde derecho (filas de tabla).
//  - "above": arriba del boton (pie del menu lateral). En la barra de arriba
//    del celular el CSS (.tf-topbar .tf-menu) lo vuelve a poner absoluto.
// Se cierra al hacer scroll o cambiar el tamaño, porque quedaria desfasado.
export function useFixedMenu(
  anchor: RefObject<HTMLElement | null>,
  open: boolean,
  close: () => void,
  placement: "below-right" | "above",
  width = 320
) {
  const [style, setStyle] = useState<CSSProperties>();
  const place = useCallback(() => {
    if (!anchor.current) return;
    const r = anchor.current.getBoundingClientRect();
    setStyle(
      placement === "below-right"
        ? { position: "fixed", top: r.bottom + 4, right: window.innerWidth - r.right, left: "auto", textAlign: "left" }
        : {
            position: "fixed",
            left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
            bottom: window.innerHeight - r.top + 8,
            maxHeight: r.top - 16,
            display: "flex",
            flexDirection: "column",
            zIndex: 60,
          }
    );
  }, [anchor, placement, width]);
  useEffect(() => {
    if (!open) return;
    // El scroll dentro del propio menu (una lista larga) no lo cierra.
    const onScroll = (e: Event) => {
      if (e.target instanceof Element && e.target.closest(".tf-menu")) return;
      close();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);
  return { style: style ?? { visibility: "hidden" as const }, place };
}
