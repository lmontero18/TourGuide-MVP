import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

interface SidebarBrandProps {
  /** Logo de la AGENCIA (marca blanca): iniciales o imagen */
  logo: ReactNode;
  name: string;
  city?: string;
  style?: CSSProperties;
}

// Marca de la agencia arriba del menu. El logo de Tourfy no va aca.
export function SidebarBrand({ logo, name, city, style }: SidebarBrandProps) {
  return (
    <div className="tf-brand" style={style}>
      <div className="tf-brand-logo">{logo}</div>
      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
        <span className="tf-brand-name" style={{ fontSize: 13, lineHeight: "18px" }}>
          {name}
        </span>
        {city && (
          <span className="caption" style={{ color: "var(--text-3)" }}>
            {city}
          </span>
        )}
      </div>
    </div>
  );
}

export function NavGroup({ children }: { children: ReactNode }) {
  return <div className="tf-nav">{children}</div>;
}

export function NavLabel({ children }: { children: ReactNode }) {
  return <span className="tf-nav-label">{children}</span>;
}

interface NavItemProps {
  icon: LucideIcon;
  children: ReactNode;
  /** Pagina actual: aria-current="page" */
  current?: boolean;
  /** Contador (blanco solo para "Por responder") */
  badge?: ReactNode;
  href?: string;
  className?: string;
}

// Item del menu lateral. Con `href` es un link; sin `href` es de muestra
// (vista previa del producto) y no recibe foco.
export function NavItem({ icon, children, current, badge, href, className }: NavItemProps) {
  const content = (
    <>
      <Icon icon={icon} />
      {children}
      {badge}
    </>
  );
  const props = { className: cn("tf-nav-item", className), "aria-current": current ? ("page" as const) : undefined };
  return href ? (
    <a href={href} {...props}>
      {content}
    </a>
  ) : (
    <div {...props}>{content}</div>
  );
}

export function Powered({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <span className="tf-powered" style={style}>
      {children}
    </span>
  );
}
