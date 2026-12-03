"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { LANDING_ROOT_ID } from "./theme";

// Unico componente cliente del "reveal": anima la aparicion de los .lp-reveal
// al hacer scroll, con retraso escalonado entre hermanos. Sin JS (o con
// movimiento reducido) todo se ve desde el principio: el CSS solo oculta
// cuando la raiz tiene .lp-js, que se pone aca.
export function Reveal() {
  // En el blog Reveal vive en el layout y no se vuelve a montar al navegar
  // entre paginas: se re-ejecuta con cada ruta para observar lo nuevo (si
  // no, lo que llega navegando queda con opacidad 0).
  const pathname = usePathname();

  useEffect(() => {
    const root = document.getElementById(LANDING_ROOT_ID);
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

    const els = Array.from(root.querySelectorAll<HTMLElement>(".lp-reveal"));
    const timers: number[] = [];

    for (const el of els) {
      const siblings = Array.from(el.parentElement?.children ?? []).filter((c) => c.classList.contains("lp-reveal"));
      el.style.setProperty("--d", `${Math.max(0, siblings.indexOf(el)) * 90}ms`);
      // Lo que ya quedo arriba (recarga a mitad de pagina, link con #ancla)
      // se muestra sin animar: si no, quedaria oculto al volver a subir.
      if (el.getBoundingClientRect().bottom < 0) el.classList.add("is-in");
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.classList.add("is-in");
          io.unobserve(el);
          // Despues de entrar, el hover (.lp-lift) no hereda el retraso
          timers.push(window.setTimeout(() => el.style.setProperty("--d", "0ms"), 1400));
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );

    root.classList.add("lp-js");
    for (const el of els) if (!el.classList.contains("is-in")) io.observe(el);

    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [pathname]);

  return null;
}
