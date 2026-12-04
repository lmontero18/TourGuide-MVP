"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useLocale } from "next-intl";
import { Check, ChevronDown, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

interface TimePickerProps {
  /** "HH:MM" 24 h */
  value: string;
  onChange: (value: string) => void;
  /** Para lectores de pantalla ("Abre a las Lunes") */
  label: string;
  /** Minutos entre opciones */
  step?: number;
  disabled?: boolean;
  className?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

// Selector de hora con el look de Input y la lista del menu del design
// system (el <input type="time"> nativo abre el picker azul del navegador).
export function TimePicker({ value, onChange, label, step = 30, disabled, className }: TimePickerProps) {
  const locale = useLocale();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const fmt = useMemo(() => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }), [locale]);
  const show = (hhmm: string) => fmt.format(new Date(`2000-01-01T${hhmm}:00Z`));
  // Cada `step` minutos; si el valor guardado no cae en la grilla, va igual.
  const options = useMemo(() => {
    const list: string[] = [];
    for (let m = 0; m < 24 * 60; m += step) list.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    if (value && !list.includes(value)) list.push(value);
    return list.sort();
  }, [step, value]);

  // Al abrir, la opcion activa es la elegida.
  const openList = () => {
    setActive(Math.max(0, options.indexOf(value)));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    // El elegido queda a la vista al abrir.
    const i = Math.max(0, options.indexOf(value));
    requestAnimationFrame(() => listRef.current?.children[i]?.scrollIntoView({ block: "center" }));
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, options, value]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return openList();
      const next = Math.min(options.length - 1, Math.max(0, active + (e.key === "ArrowDown" ? 1 : -1)));
      setActive(next);
      listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
    }
    if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      pick(options[active]);
    }
  };

  return (
    <div ref={rootRef} className={cn("tf-time", className)}>
      <button
        type="button"
        role="combobox"
        className={cn("tf-input tf-time-btn", disabled && "is-disabled")}
        aria-label={`${label}: ${show(value)}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKey}
      >
        <Icon icon={Clock} small />
        <span className="tf-num" style={{ flex: 1, textAlign: "left" }}>{show(value)}</span>
        <Icon icon={ChevronDown} small />
      </button>
      {open && (
        <ul ref={listRef} id={listId} role="listbox" aria-label={label} className="tf-menu tf-time-menu">
          {options.map((o, i) => (
            <li
              key={o}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o === value}
              className={cn("tf-menu-item", i === active && "is-active", o === value && "is-selected")}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(o)}
            >
              <span className="tf-num" style={{ flex: 1 }}>{show(o)}</span>
              {o === value && <Icon icon={Check} small />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
