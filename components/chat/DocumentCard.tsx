"use client";

import { useTranslations } from "next-intl";
import { Download, FileText } from "lucide-react";

const KIND: Record<string, string> = { doc: "Word", docx: "Word", xls: "Excel", xlsx: "Excel", ppt: "PowerPoint", pptx: "PowerPoint" };

interface DocumentCardProps {
  filename: string;
  // URL firmada. null mientras se firma o si el archivo no se guardo.
  url: string | null;
  // El PDF se abre en otra pestaña; lo demas se baja al tocar la tarjeta.
  isPdf: boolean;
  missing: boolean;
  pending?: React.ReactNode;
}

// Documento del chat: nombre, tipo y el icono de descargar. Sin archivo
// guardado (tipo que no guardamos o ya vencido) dice donde verlo.
export default function DocumentCard({ filename, url, isPdf, missing, pending }: DocumentCardProps) {
  const t = useTranslations("dashboard.chat");
  const ext = /\.([a-z0-9]{2,5})$/i.exec(filename)?.[1].toLowerCase();
  const kind = ext ? (KIND[ext] ?? ext.toUpperCase()) : null;
  const downloadUrl = url ? `${url}${url.includes("?") ? "&" : "?"}download=${encodeURIComponent(filename)}` : undefined;
  const detail = missing ? t("documentOnPhone") : kind;

  return (
    <div className="tf-doc-card">
      <a
        className="tf-doc-card-main"
        href={isPdf ? (url ?? undefined) : downloadUrl}
        target={isPdf ? "_blank" : undefined}
        rel="noopener noreferrer"
        title={filename}
      >
        <span className="tf-doc-card-icon" aria-hidden>
          <FileText size={16} />
        </span>
        <span style={{ minWidth: 0, flex: 1 }}>
          <span className="tf-doc-card-name">{filename}</span>
          {detail && <span className="tf-doc-card-detail">{detail}</span>}
        </span>
      </a>
      {pending ??
        (!missing && (
          <a className="tf-doc-card-download" href={downloadUrl} rel="noopener noreferrer" aria-label={t("downloadDocument", { name: filename })} title={t("download")}>
            <Download size={16} />
          </a>
        ))}
    </div>
  );
}
