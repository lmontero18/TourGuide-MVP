"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/tourfy";
import type { LandingContent } from "@/lib/landing/content";
import { buildDemoSteps, demoChapterRange, demoStateAt } from "@/lib/landing/demoScript";
import { DemoPanel } from "./DemoPanel";

// Demo del producto en el hero: el panel de verdad moviendose solo, con datos
// inventados. Aca esta el reproductor; la pantalla es DemoPanel.tsx y el guion,
// lib/landing/demoScript.ts.

const REDUCED = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(REDUCED);
      mq.addEventListener("change", notify);
      return () => mq.removeEventListener("change", notify);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

// Solo corre mientras se ve: no gasta nada fuera de pantalla.
function useInView(ref: RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

export function HeroDemo({ c }: { c: LandingContent }) {
  const d = c.demo;
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root);
  const steps = useMemo(() => buildDemoSteps(d.texts), [d.texts]);
  const [index, setIndex] = useState(0);
  // null: nadie toco el boton. Con "reducir movimiento" arranca en pausa.
  const [paused, setPaused] = useState<boolean | null>(null);
  const stopped = paused ?? reduced;
  const playing = inView && !stopped;
  const state = useMemo(() => {
    // Sin movimiento y sin tocar nada: la primera parte ya terminada, no la bandeja casi vacia
    const still = reduced && paused === null && index === 0;
    return demoStateAt(steps, still ? demoChapterRange(steps, "bot", d.texts).last : index, d.texts);
  }, [steps, index, d.texts, reduced, paused]);

  useEffect(() => {
    if (!playing) return;
    const next = (index + 1) % steps.length;
    const wait = next === 0 ? 400 : steps[next].at - steps[index].at;
    const timer = setTimeout(() => setIndex(next), wait);
    return () => clearTimeout(timer);
  }, [playing, index, steps]);

  return (
    <div ref={root} className="lp-demo lp-mockin">
      <div className="lp-demo-frame">
        <div className="lp-demo-window">
          <p className="tf-sr">{d.label}</p>
          <DemoPanel c={c} state={state} animated={!reduced} />
        </div>
      </div>
      <Button variant="ghost" size="sm" iconOnly icon={stopped ? Play : Pause} className="lp-demo-pause" aria-label={stopped ? d.play : d.pause} onClick={() => setPaused(!stopped)} />
    </div>
  );
}
