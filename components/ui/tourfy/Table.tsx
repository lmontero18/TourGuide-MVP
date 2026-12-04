import type { HTMLAttributes, KeyboardEvent, ReactNode, TableHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// Tabla (Table): encabezados en mayusculas, filas de 52 px. `tf-r` alinea
// numeros a la derecha.
export function Table({ className, children, ...rest }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="tf-table-scroll" style={{ overflowX: "auto", borderRadius: "var(--radius-xl)" }}>
      <table className={cn("tf-table", className)} {...rest}>
        {children}
      </table>
    </div>
  );
}

interface TrProps extends HTMLAttributes<HTMLTableRowElement> {
  /** Fila que abre algo (ficha, detalle): con teclado tambien */
  onOpen?: () => void;
  selected?: boolean;
  disabled?: boolean;
  children: ReactNode;
}

export function Tr({ onOpen, selected, disabled, className, children, ...rest }: TrProps) {
  const onKeyDown = onOpen
    ? (e: KeyboardEvent<HTMLTableRowElement>) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }
    : undefined;
  return (
    <tr
      className={cn(onOpen && "tf-tr", selected && "is-selected", disabled && "is-disabled", className)}
      onClick={onOpen}
      onKeyDown={onKeyDown}
      tabIndex={onOpen ? 0 : undefined}
      aria-selected={selected || undefined}
      {...rest}
    >
      {children}
    </tr>
  );
}
