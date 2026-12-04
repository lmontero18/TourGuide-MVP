import { PageHeader } from "@/components/ui/tourfy";

interface PageLoadingShellProps {
  title: string;
  /** Placeholders de las acciones que la pagina real pone en el encabezado. */
  actions?: React.ReactNode;
  /** Ya no se usa: el contenido va en .tf-page como en las paginas reales. */
  bodyClassName?: string;
  children: React.ReactNode;
}

// Estructura comun de las paginas del dashboard (encabezado + contenido) para
// los loading.tsx: el skeleton queda donde va el contenido real.
export default function PageLoadingShell({ title, actions, children }: PageLoadingShellProps) {
  return (
    <div className="tf-page">
      <PageHeader title={title} actions={actions} />
      {children}
    </div>
  );
}
