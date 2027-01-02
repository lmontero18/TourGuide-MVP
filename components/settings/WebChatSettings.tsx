"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check, Copy, Mail } from "lucide-react";
import { ProLockFor } from "@/components/plans/ProGate";
import OrgLogoField from "@/components/settings/OrgLogoField";
import { Alert, Button, ButtonLink, Field, Segmented, Switch } from "@/components/ui/tourfy";
import WebChatPreview from "@/components/webchat/WebChatPreview";
import { useAuth } from "@/hooks/useAuth";
import { useOrganization } from "@/hooks/useOrganization";
import { hasFeature, hasWebChat } from "@/lib/features";
import { orgInitials, orgLogoUrl } from "@/lib/orgLogo";
import { queryKeys } from "@/lib/query/keys";
import { SITE_URL } from "@/lib/seo";
import {
  WEB_BUTTON_MAX, WEB_COLOR, WEB_COLORS, WEB_GREETING_MAX, WEB_TOURS_MAX,
  publicWebChat, webChatSnippet, webDefaults, webLang, type WebLang,
} from "@/lib/webchat/config";
import type { Organization, WebChatSettings as Settings } from "@/types";

// Configuracion > Chat web: como se ve el chat de la pagina de la agencia, los
// tours que ofrece y el codigo para pegarlo. Ver docs/web-chat.md.
export default function WebChatSettings() {
  const t = useTranslations("dashboard.settings.webChat");
  const { featureFlags } = useAuth();
  const { data: org, isError } = useOrganization();
  if (!hasFeature(featureFlags, "webChat")) return null;
  if (!hasWebChat(featureFlags)) return <ProLockFor feature="webChat" />;
  if (isError) return <Alert tone="error" title={t("errorLoad")} />;
  if (!org) return <div className="tf-skel" style={{ height: 320 }} aria-hidden />;
  return <Form org={org} />;
}

const sectionStyle = { display: "flex", flexDirection: "column", gap: 4 } as const;
// Todos los campos siempre presentes, para comparar lo guardado con lo escrito.
const complete = (s: Settings | undefined) => ({
  enabled: s?.enabled ?? false,
  color: s?.color ?? WEB_COLOR,
  greeting: { es: s?.greeting?.es ?? "", en: s?.greeting?.en ?? "" },
  button: { es: s?.button?.es ?? "", en: s?.button?.en ?? "" },
  side: s?.side ?? "right",
  tours: s?.tours ?? [],
  reply_email: s?.reply_email ?? "",
});

function Form({ org }: { org: Organization }) {
  const t = useTranslations("dashboard.settings.webChat");
  const { orgLogoPath } = useAuth();
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<WebLang>(webLang(useLocale()));
  const [baseline, setBaseline] = useState(() => complete(org.bot_config?.web_chat));
  const [value, setValue] = useState(baseline);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(value) !== JSON.stringify(baseline);
  const set = (patch: Partial<typeof value>) => setValue((prev) => ({ ...prev, ...patch }));

  const tours = (org.tours ?? []).filter((tour) => tour.name.trim());
  // Un tour borrado de la lista no cuenta para el tope.
  const picked = value.tours.filter((id) => tours.some((tour) => tour.id === id));
  const code = webChatSnippet(SITE_URL, org.slug);
  const mail = `mailto:?subject=${encodeURIComponent(t("install.mailSubject", { agency: org.name }))}&body=${encodeURIComponent(t("install.mailBody", { code }))}`;

  const save = async (next: typeof value, message: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bot_config: { web_chat: next } }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error ?? t("errorSave"));
      queryClient.setQueryData<Organization>(queryKeys.organization, (prev) =>
        prev ? { ...prev, bot_config: { ...prev.bot_config, web_chat: next } } : prev
      );
      setBaseline(next);
      toast.success(message);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errorSave"));
      return false;
    } finally {
      setSaving(false);
    }
  };

  // El interruptor se guarda solo, sin llevarse lo que esta a medio escribir.
  const toggle = async (enabled: boolean) => {
    if (await save({ ...baseline, enabled }, enabled ? t("turnedOn") : t("turnedOff"))) set({ enabled });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(t("install.copied"));
    } catch {
      toast.error(t("install.copyError"));
    }
  };

  return (
    <div className="tf-webchat">
      <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
        <section className="tf-card tf-section">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
            <div style={sectionStyle}>
              <h2 className="section-title" style={{ margin: 0 }}>{t("title")}</h2>
              <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{t("sub")}</p>
            </div>
            <Switch label={t("show")} checked={value.enabled} disabled={saving} onChange={(on) => void toggle(on)} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="tf-field-label">{t("langLabel")}</span>
            <Segmented
              label={t("langLabel")}
              value={lang}
              onChange={setLang}
              options={[{ value: "es", label: t("langs.es") }, { value: "en", label: t("langs.en") }]}
            />
            <span className="tf-field-help">{t("langHelp")}</span>
          </div>
          <OrgLogoField orgName={org.name} hint={t("logoHint")} />
          <Field
            label={t("button")}
            value={value.button[lang]}
            placeholder={webDefaults(lang).button}
            maxLength={WEB_BUTTON_MAX}
            onChange={(e) => set({ button: { ...value.button, [lang]: e.target.value } })}
          />
          <Field
            label={t("greeting")}
            value={value.greeting[lang]}
            placeholder={webDefaults(lang).greeting}
            maxLength={WEB_GREETING_MAX}
            onChange={(e) => set({ greeting: { ...value.greeting, [lang]: e.target.value } })}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="tf-field-label">{t("color")}</span>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: "4px 0" }}>
              {WEB_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className="tf-swatch"
                  aria-label={t(`colors.${color.slice(1)}`)}
                  aria-pressed={value.color === color}
                  style={{ background: color }}
                  onClick={() => set({ color })}
                />
              ))}
              <label className="tf-swatch-custom">
                <input type="color" value={value.color} onChange={(e) => set({ color: e.target.value })} />
                {t("colorOther")}
              </label>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="tf-field-label">{t("side")}</span>
            <Segmented
              label={t("side")}
              value={value.side}
              onChange={(side) => set({ side })}
              options={[{ value: "left", label: t("sides.left") }, { value: "right", label: t("sides.right") }]}
            />
          </div>
          <Field
            label={t("replyEmail")}
            help={t("replyEmailHelp")}
            type="email"
            value={value.reply_email}
            maxLength={160}
            onChange={(e) => set({ reply_email: e.target.value.trim() })}
          />
        </section>

        <section className="tf-card tf-section">
          <div style={sectionStyle}>
            <h2 className="section-title" style={{ margin: 0 }}>{t("tours.title")}</h2>
            <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{tours.length ? t("tours.sub") : t("tours.empty")}</p>
          </div>
          {tours.length > 0 && (
            <div>
              {tours.map((tour) => {
                const on = picked.includes(tour.id);
                return (
                  <label key={tour.id} className="tf-check-row">
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={!on && picked.length >= WEB_TOURS_MAX}
                      onChange={() => set({ tours: on ? picked.filter((id) => id !== tour.id) : [...picked, tour.id] })}
                    />
                    {tour.name}
                  </label>
                );
              })}
            </div>
          )}
        </section>

        {dirty && (
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button variant="ghost" disabled={saving} onClick={() => setValue(baseline)}>{t("discard")}</Button>
            <Button variant="primary" icon={Check} disabled={saving} onClick={() => void save(value, t("saved"))}>{saving ? t("saving") : t("save")}</Button>
          </div>
        )}

        <section className="tf-card tf-section">
          <div style={sectionStyle}>
            <h2 className="section-title" style={{ margin: 0 }}>{t("install.title")}</h2>
            <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{t("install.sub")}</p>
            <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{t("install.wordpress")}</p>
          </div>
          <code className="mono tf-code">{code}</code>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <Button variant="primary" icon={Copy} onClick={() => void copy()}>{t("install.copy")}</Button>
            <ButtonLink href={mail} variant="secondary" icon={Mail}>{t("install.send")}</ButtonLink>
          </div>
        </section>
      </div>

      <section aria-label={t("preview")} className="tf-webchat-preview">
        <WebChatPreview
          off={value.enabled ? null : t("previewOff")}
          lang={lang}
          config={publicWebChat({
            name: org.name,
            logo: orgLogoUrl(orgLogoPath),
            initials: orgInitials(org.name),
            tours,
            settings: { ...value, tours: picked },
          })}
        />
      </section>
    </div>
  );
}
