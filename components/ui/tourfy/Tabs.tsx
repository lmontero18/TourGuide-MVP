"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";
import { Badge } from "./Badge";

export interface TabItem<K extends string = string> {
  key: K;
  label: ReactNode;
  /** Con href la pestaña es un link (secciones con URL propia) */
  href?: string;
  count?: ReactNode;
  disabled?: boolean;
}

interface TabsProps<K extends string> {
  items: TabItem<K>[];
  value: K;
  onChange?: (key: K) => void;
  /** Nombre del grupo para lectores de pantalla */
  label: string;
  className?: string;
}

// Pestañas con subrayado (Tabs). Las de link marcan la actual con
// aria-current; las de boton son un tablist.
export function Tabs<K extends string>({ items, value, onChange, label, className }: TabsProps<K>) {
  const asLinks = items.every((item) => item.href);
  return (
    <div className={cn("tf-tabs", className)} role={asLinks ? undefined : "tablist"} aria-label={label}>
      {items.map((item) => {
        const selected = item.key === value;
        const content = (
          <>
            {item.label}
            {item.count != null && <Badge>{item.count}</Badge>}
          </>
        );
        if (asLinks) {
          return (
            <Link
              key={item.key}
              href={item.href!}
              className={cn("tf-tab", item.disabled && "is-disabled")}
              aria-current={selected ? "page" : undefined}
            >
              {content}
            </Link>
          );
        }
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={selected}
            disabled={item.disabled}
            className={cn("tf-tab", item.disabled && "is-disabled")}
            onClick={() => onChange?.(item.key)}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}

export interface SegmentedOption<V extends string> {
  value: V;
  label: ReactNode;
  icon?: LucideIcon;
}

interface SegmentedProps<V extends string> {
  options: SegmentedOption<V>[];
  value: V;
  onChange: (value: V) => void;
  label: string;
  className?: string;
}

// Selector de 2-4 opciones (Segmented): Tablero / Lista, periodos.
export function Segmented<V extends string>({ options, value, onChange, label, className }: SegmentedProps<V>) {
  // Pastilla que se desliza bajo la opcion elegida (en vez de saltar de golpe).
  const ref = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const measure = () => {
      const el = root.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
      setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    // Tambien cada boton: cambia de ancho si aparece o se va su contador
    root.querySelectorAll("button").forEach((button) => ro.observe(button));
    return () => ro.disconnect();
  }, [value, options.length]);
  return (
    <div ref={ref} className={cn("tf-seg", pill && "has-pill", className)} role="group" aria-label={label}>
      {pill && <span className="tf-seg-pill" aria-hidden="true" style={{ width: pill.w, transform: `translateX(${pill.x}px)` }} />}
      {options.map((opt) => (
        <button key={opt.value} type="button" aria-pressed={opt.value === value} onClick={() => onChange(opt.value)}>
          {opt.icon && <Icon icon={opt.icon} />}
          {opt.label}
        </button>
      ))}
    </div>
  );
}
