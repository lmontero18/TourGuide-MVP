"use client";

interface TopBarProps {
  title: string;
  children?: React.ReactNode;
}

// Barra de titulo vieja: queda solo mientras una pantalla no pasa a
// PageHeader. El usuario, el tema y los avisos viven en el menu lateral
// (y en MobileTopBar en el celular).
export default function TopBar({ title, children }: TopBarProps) {
  return (
    <header className="flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 md:px-5">
      <h1 className="page-title min-w-0 truncate">{title}</h1>
      <div className="flex shrink-0 items-center gap-1.5 md:gap-3">{children}</div>
    </header>
  );
}
