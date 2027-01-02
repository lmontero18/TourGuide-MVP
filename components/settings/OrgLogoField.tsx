"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { ORG_LOGO_MAX_BYTES, ORG_LOGO_TYPES, orgInitials, orgLogoUrl } from "@/lib/orgLogo";

// Logo de la agencia en Configuracion (flag orgBranding). Se guarda al elegir
// el archivo, aparte del boton "Guardar" del formulario, y el menu lo muestra
// al instante.
interface Props {
  orgName: string;
  // Que se explica debajo, si no es el menu del panel (ej. Chat web).
  hint?: string;
}

export default function OrgLogoField({ orgName, hint }: Props) {
  const t = useTranslations("dashboard.settings.org");
  const tErr = useTranslations("apiErrors");
  const { orgLogoPath, setOrgBranding } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const logoUrl = orgLogoUrl(orgLogoPath);

  const upload = async (file: File) => {
    // Mismo chequeo que el server, para no subir 4 MB y que lo rechace.
    if (!ORG_LOGO_TYPES.includes(file.type)) return toast.error(tErr("logoType"));
    if (file.size > ORG_LOGO_MAX_BYTES) return toast.error(tErr("logoTooLarge"));
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/organizations/logo", { method: "POST", body });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? tErr("logoSaveFailed"));
      setOrgBranding({ logoPath: result.logo_path });
      toast.success(t("logoSaved"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("logoSaveFailed"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/organizations/logo", { method: "DELETE" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? tErr("logoSaveFailed"));
      setOrgBranding({ logoPath: null });
      toast.success(t("logoRemoved"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("logoSaveFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <span className="tf-field-label">{t("logo")}</span>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 6 }}>
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- logo subido por la agencia, URL publica de Supabase
          <img src={logoUrl} alt="" style={{ width: 48, height: 48, flex: "none", borderRadius: "var(--radius-lg)", objectFit: "contain", background: "var(--surface-2)", border: "1px solid var(--border)" }} />
        ) : (
          <div className="tf-brand-logo" style={{ width: 48, height: 48, flex: "none", borderRadius: "var(--radius-lg)", fontSize: 14 }}>
            {orgInitials(orgName)}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy}
              className="tf-btn tf-btn--secondary tf-btn--sm"
            >
              {logoUrl ? t("logoChange") : t("logoUpload")}
            </button>
            {logoUrl && (
              <button
                type="button"
                onClick={remove}
                disabled={busy}
                className="tf-btn tf-btn--ghost tf-btn--sm"
              >
                {t("logoRemove")}
              </button>
            )}
          </div>
          <p className="tf-field-help" style={{ margin: "6px 0 0" }}>{hint ?? t("logoHint")}</p>
        </div>
        <input
          ref={input}
          type="file"
          accept={ORG_LOGO_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) upload(file);
          }}
        />
      </div>
    </div>
  );
}
