"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import SettingsShell from "@/components/settings/SettingsShell";
import { useWhatsAppAccount } from "@/hooks/useWhatsAppAccount";
import { queryKeys } from "@/lib/query/keys";
import ConnectWhatsAppButton from "@/components/whatsapp/ConnectWhatsAppButton";
import BillingCard from "@/components/whatsapp/BillingCard";
import WhatsAppSettingsSkeleton from "@/components/skeletons/WhatsAppSettingsSkeleton";
import { useAuth } from "@/hooks/useAuth";
import { hasFeature } from "@/lib/features";
import { Alert } from "@/components/ui/tourfy";

export default function WhatsAppSettingsPage() {
  const t = useTranslations("dashboard.settings.whatsapp");
  const { featureFlags } = useAuth();
  const queryClient = useQueryClient();
  const { data: account = null, isPending: loading, refetch } = useWhatsAppAccount();
  const [disconnecting, setDisconnecting] = useState(false);
  const loadAccount = () => refetch();

  const handleDisconnect = async () => {
    if (!confirm(t("disconnectConfirm"))) return;
    setDisconnecting(true);
    try {
      const res = await fetch("/api/whatsapp/disconnect", { method: "POST" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? t("errors.disconnect"));
      queryClient.setQueryData(queryKeys.whatsappAccount, null);
      toast.success(t("disconnectedToast"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errors.disconnect"));
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <SettingsShell>
        {loading ? <WhatsAppSettingsSkeleton /> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {account ? (
            <section className="tf-card tf-section">
              <h2 className="section-title" style={{ margin: 0 }}>{t("connectedNumber")}</h2>
              <div className="tf-alert tf-alert--success" style={{ alignItems: "center", justifyContent: "space-between" }}>
                <div className="flex items-center gap-3">
                  <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--success)" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" >
                      <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div>
                    <p className="tf-alert-title" style={{ margin: 0 }}>{t("connected")}</p>
                    <p className="tf-alert-text mono" style={{ margin: 0 }}>{account.phone_number || "—"}</p>
                  </div>
                </div>
                <button
                  onClick={handleDisconnect}
                  disabled={disconnecting}
                  className="tf-btn tf-btn--ghost tf-btn--sm"
                >
                  {disconnecting ? t("disconnecting") : t("disconnect")}
                </button>
              </div>
            </section>
          ) : null}

          {!loading && account?.waba_id && (
            <BillingCard wabaId={account.waba_id} paymentFailedAt={account.payment_failed_at} />
          )}

          {!loading && !account && (
            <>
            {/* Acción primaria: conectar con un clic vía Embedded Signup */}
            <section className="tf-card tf-section">
              <h2 className="section-title" style={{ margin: 0 }}>{t("connectTitle")}</h2>
              <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>
                {t("connectSub")}
              </p>
              {/* Coexistencia: lo que Meta exige antes de conectar el numero de
                  la app WhatsApp Business (visto en el onboarding de Cocos
                  Tours, 4/12). Sin esto el popup rechaza el numero. */}
              {hasFeature(featureFlags, "historyImport") && (
                <Alert tone="info" title={t("checklist.title")}>
                  <ol style={{ margin: "4px 0 0", paddingLeft: 18, display: "flex", flexDirection: "column", gap: 4 }}>
                    <li>{t("checklist.computer")}</li>
                    <li>{t("checklist.update")}</li>
                    <li>{t("checklist.lists")}</li>
                    <li>{t("checklist.existing")}</li>
                  </ol>
                  <span style={{ display: "block", marginTop: 6 }}>{t("checklist.safe")}</span>
                </Alert>
              )}
              <ConnectWhatsAppButton
                businessApp={hasFeature(featureFlags, "historyImport")}
                onConnected={() => { void loadAccount(); }}
              />
            </section>

            </>
          )}
        </div>
        )}
    </SettingsShell>
  );
}
