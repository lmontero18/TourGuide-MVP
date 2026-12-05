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
  const [submitting, setSubmitting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [showManual, setShowManual] = useState(false);

  const [wabaId, setWabaId] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const loadAccount = () => refetch();

  const handleConnect = async () => {
    if (!wabaId.trim() || !phoneNumberId.trim() || !accessToken.trim()) {
      toast.error(t("errors.missingFields"));
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/whatsapp/connect-manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          waba_id: wabaId.trim(),
          phone_number_id: phoneNumberId.trim(),
          access_token: accessToken.trim(),
          phone_number: phoneNumber.trim() || undefined,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? t("errors.connect"));
      await loadAccount();
      toast.success(t("connectedToast"));
      setWabaId("");
      setPhoneNumberId("");
      setAccessToken("");
      setPhoneNumber("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errors.connect"));
    } finally {
      setSubmitting(false);
    }
  };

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

            {/* Fallback avanzado: conexión manual con credenciales de Meta */}
            <section className="tf-card tf-section">
              <button
                type="button"
                onClick={() => setShowManual((s) => !s)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="section-title">{t("manualTitle")}</span>
                <svg
                  width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  style={{ color: "var(--text-3)", transition: "transform .15s", transform: showManual ? "rotate(180deg)" : undefined }}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {showManual && (
              <div style={{ marginTop: 12 }}>
              <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>
                {t("manualSub")}
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 12 }}>
                <div>
                  <label className="tf-field-label tf-control-label">{t("wabaId")}</label>
                  <input
                    type="text"
                    value={wabaId}
                    onChange={(e) => setWabaId(e.target.value)}
                    placeholder="1234567890123456"
                    className="tf-control mono"
                  />
                </div>

                <div>
                  <label className="tf-field-label tf-control-label">{t("phoneNumberId")}</label>
                  <input
                    type="text"
                    value={phoneNumberId}
                    onChange={(e) => setPhoneNumberId(e.target.value)}
                    placeholder="9876543210987654"
                    className="tf-control mono"
                  />
                </div>

                <div>
                  <label className="tf-field-label tf-control-label">{t("accessToken")}</label>
                  <textarea
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    placeholder="EAAJZC..."
                    rows={3}
                    className="tf-control mono" style={{ resize: "none" }}
                  />
                  <p className="tf-field-help" style={{ margin: "4px 0 0" }}>
                    {t("accessTokenHint")}
                  </p>
                </div>

                <div>
                  <label className="tf-field-label tf-control-label">
                    {t("displayPhone")} <span style={{ color: "var(--text-3)", fontWeight: 400 }}>({t("optional")})</span>
                  </label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+1 555 123 4567"
                    className="tf-control"
                  />
                </div>
              </div>

              <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
                <button
                  onClick={handleConnect}
                  disabled={submitting}
                  className="tf-btn tf-btn--primary"
                >
                  {submitting ? t("connecting") : t("connectTitle")}
                </button>
              </div>
              </div>
              )}
            </section>
            </>
          )}
        </div>
        )}
    </SettingsShell>
  );
}
