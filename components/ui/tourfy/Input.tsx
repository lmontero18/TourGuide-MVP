import { useId, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from "react";
import { CircleAlert, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

interface FieldProps extends Omit<ComponentPropsWithoutRef<"input">, "prefix"> {
  /** Etiqueta visible siempre (el placeholder no es etiqueta) */
  label: string;
  help?: ReactNode;
  /** Consecuencia + como arreglarlo */
  error?: ReactNode;
  icon?: LucideIcon;
  prefix?: ReactNode;
  suffix?: ReactNode;
}

// Campo con etiqueta arriba y ayuda o error abajo (Input).
export function Field({ label, help, error, icon, prefix, suffix, disabled, id, className, ...rest }: FieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  return (
    <div className={cn("tf-field", className)}>
      <label className="tf-field-label" htmlFor={inputId}>
        {label}
      </label>
      <div className={cn("tf-input", error && "is-error", disabled && "is-disabled")}>
        {icon && <Icon icon={icon} />}
        {prefix && <span className="tf-affix">{prefix}</span>}
        <input
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || help ? hintId : undefined}
          {...rest}
        />
        {suffix && <span className="tf-affix">{suffix}</span>}
      </div>
      {error ? (
        <span id={hintId} className="tf-field-error">
          <Icon icon={CircleAlert} small />
          {error}
        </span>
      ) : (
        help && (
          <span id={hintId} className="tf-field-help">
            {help}
          </span>
        )
      )}
    </div>
  );
}

interface SearchPreviewProps {
  placeholder: string;
  /** Atajo de teclado, en Geist Mono ("⌘K") */
  shortcut?: string;
  className?: string;
  style?: CSSProperties;
}

// Buscador de muestra, sin input real: para vistas previas del producto.
export function SearchPreview({ placeholder, shortcut, className, style }: SearchPreviewProps) {
  return (
    <div className={cn("tf-input tf-input--search", className)} style={style}>
      <Icon icon={Search} />
      <span
        className="caption"
        style={{ flex: 1, minWidth: 0, color: "var(--text-3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
      >
        {placeholder}
      </span>
      {shortcut && <span className="tf-kbd">{shortcut}</span>}
    </div>
  );
}
