import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "success" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonStyleProps {
  /** Una primaria por zona; `success` solo para "Marcar reservado". */
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icono Lucide a la izquierda del texto */
  icon?: LucideIcon;
  /** Boton de solo icono: requiere `aria-label`. */
  iconOnly?: boolean;
  /** Spinner dentro del boton, que conserva su ancho */
  loading?: boolean;
  className?: string;
  children?: ReactNode;
}

export function buttonClassName({
  variant = "secondary",
  size = "md",
  iconOnly,
  loading,
  className,
}: Pick<ButtonStyleProps, "variant" | "size" | "iconOnly" | "loading" | "className">) {
  return cn(
    "tf-btn",
    `tf-btn--${variant}`,
    size !== "md" && `tf-btn--${size}`,
    iconOnly && "tf-btn--icon",
    loading && "is-loading",
    className,
  );
}

function Content({ icon, children }: Pick<ButtonStyleProps, "icon" | "children">) {
  return (
    <>
      {icon && <Icon icon={icon} />}
      {children}
    </>
  );
}

type ButtonProps = ButtonStyleProps & Omit<ComponentPropsWithoutRef<"button">, keyof ButtonStyleProps>;

// Button del design system (design-system/components/Button). Texto: verbo +
// objeto ("Guardar cambios"), nunca "OK" ni "Aceptar".
export function Button({ variant, size, icon, iconOnly, loading, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      aria-busy={loading || undefined}
      className={buttonClassName({ variant, size, iconOnly, loading, className })}
      {...rest}
    >
      <Content icon={icon}>{children}</Content>
    </button>
  );
}

type ButtonLinkProps = ButtonStyleProps &
  Omit<ComponentPropsWithoutRef<"a">, keyof ButtonStyleProps | "href"> & {
    href: string;
    /** Abre en pestaña nueva (links externos como WhatsApp) */
    external?: boolean;
  };

// Link con forma de boton. Rutas internas con next/link; anclas (#) y links
// externos con <a>.
export function ButtonLink({ href, external, variant, size, icon, iconOnly, className, children, ...rest }: ButtonLinkProps) {
  const cls = buttonClassName({ variant, size, iconOnly, className });
  const content = <Content icon={icon}>{children}</Content>;
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={cls} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <a href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
      {content}
    </a>
  );
}

// Boton de muestra, sin interaccion: para vistas previas del producto (el
// mockup del hero) donde no tiene que recibir foco ni clics.
export function ButtonPreview({ variant, size, icon, iconOnly, className, children }: ButtonStyleProps) {
  return (
    <span className={buttonClassName({ variant, size, iconOnly, className })}>
      <Content icon={icon}>{children}</Content>
    </span>
  );
}
