"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Bell, BellOff } from "lucide-react";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import { useDismiss, useFixedMenu } from "@/hooks/useDismiss";
import { playChime } from "@/lib/notifications/alert";
import { Button, Switch } from "@/components/ui/tourfy";

// Preferencias de avisos del navegador (CODE-175). El punto azul invita a
// activar las notificaciones del escritorio mientras sigan apagadas.
export default function NotificationBell() {
  const t = useTranslations("dashboard.notifications");
  const { sound, desktop, permission, setSound, setDesktop } = useNotificationPrefs();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const pop = useFixedMenu(anchorRef, open, close, "above");

  const muted = !sound && !desktop;
  const nudge = !desktop && permission === "default";

  return (
    <div ref={ref} style={{ display: "contents" }}>
      <span ref={anchorRef} style={{ position: "relative", display: "inline-flex" }}>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          icon={muted ? BellOff : Bell}
          onClick={() => {
            if (!open) pop.place();
            setOpen((v) => !v);
          }}
          aria-label={t("bell")}
          title={t("bell")}
          aria-expanded={open}
        />
        {nudge && <span className="tf-badge tf-badge--dot" style={{ position: "absolute", top: 4, right: 4, background: "var(--info)" }} aria-hidden="true" />}
      </span>
      {open && (
        <div role="dialog" aria-label={t("bell")} className="tf-menu" style={{ ...pop.style, width: 320, padding: 16, gap: 12 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="section-title">{t("bell")}</span>
            <span className="body" style={{ color: "var(--text-2)" }}>{t("events")}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <span className="item-title">{t("desktop")}</span>
              <span className="caption" style={{ color: "var(--text-3)" }}>{t("desktopHint")}</span>
            </div>
            <Switch
              label={t("desktop")}
              checked={desktop}
              onChange={(v) => setDesktop(v)}
              disabled={permission === "denied" || permission === "unsupported"}
            />
          </div>
          {permission === "denied" && <span className="caption" style={{ color: "var(--warning-text)" }}>{t("denied")}</span>}
          {permission === "unsupported" && <span className="caption" style={{ color: "var(--text-3)" }}>{t("unsupported")}</span>}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span className="item-title" style={{ flex: 1 }}>{t("sound")}</span>
            <Switch
              label={t("sound")}
              checked={sound}
              onChange={(v) => {
                setSound(v);
                // Al activarlo suena una vez: confirma y "desbloquea" el audio.
                if (v) playChime();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
