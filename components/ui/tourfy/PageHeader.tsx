import type { ReactNode } from "react";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Botones a la derecha (Exportar, Agregar tour...) */
  actions?: ReactNode;
}

// Titulo de pantalla + bajada + acciones, alineados abajo (como screens/*.html).
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="tf-page-head">
      <div className="tf-page-head-text">
        <h1 className="page-title">{title}</h1>
        {description && <p className="body">{description}</p>}
      </div>
      {actions && <div className="tf-row">{actions}</div>}
    </header>
  );
}
