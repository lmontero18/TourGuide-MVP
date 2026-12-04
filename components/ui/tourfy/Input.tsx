import { useId, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from "react";
import { ChevronDown, CircleAlert, Search } from "lucide-react";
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

interface FieldShellProps {
  label: string;
  /** Etiqueta solo para lectores de pantalla (campos dentro de una tabla) */
  hideLabel?: boolean;
  help?: ReactNode;
  error?: ReactNode;
  className?: string;
  inputId: string;
  hintId: string;
  inputClassName?: string;
  disabled?: boolean;
  children: ReactNode;
}

function FieldShell({ label, hideLabel, help, error, className, inputId, hintId, inputClassName, disabled, children }: FieldShellProps) {
  return (
    <div className={cn("tf-field", className)}>
      <label className={hideLabel ? "tf-sr" : "tf-field-label"} htmlFor={inputId}>
        {label}
      </label>
      <div className={cn("tf-input", inputClassName, error && "is-error", disabled && "is-disabled")}>{children}</div>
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

interface TextareaFieldProps extends ComponentPropsWithoutRef<"textarea"> {
  label: string;
  hideLabel?: boolean;
  help?: ReactNode;
  error?: ReactNode;
}

// Texto largo (descripcion de un tour, respuesta de una pregunta).
export function TextareaField({ label, hideLabel, help, error, disabled, id, className, rows = 4, ...rest }: TextareaFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  return (
    <FieldShell {...{ label, hideLabel, help, error, className, inputId, hintId, disabled }} inputClassName="tf-input--area">
      <textarea
        id={inputId}
        rows={rows}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || help ? hintId : undefined}
        style={{ whiteSpace: "pre-wrap", width: "100%", resize: "vertical" }}
        {...rest}
      />
    </FieldShell>
  );
}

interface SelectFieldProps extends ComponentPropsWithoutRef<"select"> {
  label: string;
  hideLabel?: boolean;
  help?: ReactNode;
  error?: ReactNode;
}

// Select nativo con el look de Input (accesible y con teclado sin trabajo extra).
export function SelectField({ label, hideLabel, help, error, disabled, id, className, children, ...rest }: SelectFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  return (
    <FieldShell {...{ label, hideLabel, help, error, className, inputId, hintId, disabled }} inputClassName="tf-input--select">
      <select
        id={inputId}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || help ? hintId : undefined}
        {...rest}
      >
        {children}
      </select>
      <Icon icon={ChevronDown} />
    </FieldShell>
  );
}

interface SearchInputProps extends Omit<ComponentPropsWithoutRef<"input">, "type"> {
  /** Que busca, para lectores de pantalla ("Buscar leads") */
  label: string;
}

// Buscador: icono de lupa y etiqueta oculta (el placeholder dice que busca).
export function SearchInput({ label, className, style, ...rest }: SearchInputProps) {
  return (
    <label className={cn("tf-input tf-input--search", className)} style={style}>
      <Icon icon={Search} />
      <span className="tf-sr">{label}</span>
      <input type="search" {...rest} />
    </label>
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
