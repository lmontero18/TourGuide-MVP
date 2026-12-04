"use client";

import { useTranslations } from "next-intl";
import { Check, ExternalLink } from "lucide-react";
import { Icon, buttonClassName } from "@/components/ui/tourfy";
import { useAuth } from "@/hooks/useAuth";
import { billingPortalUrl } from "@/lib/billing/portal";

// Acceso al portal de Stripe: tarjeta, facturas, datos fiscales y cancelacion.
// Settings ya es solo para admins (proxy.ts), no hace falta chequear el rol.
export default function BillingPortal() {
  const t = useTranslations("dashboard.settings.billing");
  const { user } = useAuth();

  return (
    <section className="tf-card tf-section">
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <h2 className="section-title" style={{ margin: 0 }}>{t("title")}</h2>
        <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{t("sub")}</p>
      </div>
      <ul className="tf-g2 body" style={{ margin: 0, padding: 0, listStyle: "none", gap: 8, color: "var(--text-2)" }}>
        {(["card", "invoices", "tax", "cancel"] as const).map((k) => (
          <li key={k} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ color: "var(--success-text)", display: "inline-flex" }}><Icon icon={Check} /></span>
            {t(`items.${k}`)}
          </li>
        ))}
      </ul>
      <a
        href={billingPortalUrl(user?.email)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClassName({ variant: "primary", className: "tf-self-start" })}
      >
        {t("open")}
        <Icon icon={ExternalLink} />
      </a>
      <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{t("hint")}</p>
    </section>
  );
}
