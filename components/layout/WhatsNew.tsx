"use client";


import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useChangelog } from "@/hooks/useChangelog";
import { useFixedMenu } from "@/hooks/useDismiss";
import { track } from "@/lib/usage/client";
import { Gift } from "lucide-react";
import { Button, Chip } from "@/components/ui/tourfy";

// Panel de Novedades (🎁 en la barra de arriba). El punto queda hasta que el
// usuario lo abre; lo que era nuevo al abrir se marca "Nuevo" en la lista.
export default function WhatsNew() {
  const t = useTranslations("dashboard.whatsNew");
  const locale = useLocale();
  const { entries, unseen, markSeen } = useChangelog();
  const [open, setOpen] = useState(false);
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set());
  const ref = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const closePop = useCallback(() => setOpen(false), []);
  const pop = useFixedMenu(anchorRef, open, closePop, "above");

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", handler);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", handler);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      setFreshIds(new Set(unseen.map((e) => e.id)));
      void markSeen();
      track("changelog_open", { unseen: unseen.length });
      pop.place();
    }
    setOpen((v) => !v);
  };

  if (!entries.length) return null;
  const fmt = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short" });

  return (
    <div ref={ref} style={{ display: "contents" }}>
      <span ref={anchorRef} style={{ position: "relative", display: "inline-flex" }}>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          icon={Gift}
          onClick={toggle}
          title={t("title")}
          aria-label={unseen.length ? t("unseen", { count: unseen.length }) : t("title")}
          aria-expanded={open}
        />
        {unseen.length > 0 && (
          <span className="tf-badge tf-badge--dot" style={{ position: "absolute", top: 4, right: 4, background: "var(--info)" }} aria-hidden="true" />
        )}
      </span>
      {open && (
        <div role="dialog" aria-label={t("title")} className="tf-menu" style={{ ...pop.style, width: 320, padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
            <p className="section-title" style={{ margin: 0 }}>{t("title")}</p>
            <p className="caption" style={{ margin: 0, color: "var(--text-3)" }}>{t("sub")}</p>
          </div>
          <ul style={{ margin: 0, padding: 0, listStyle: "none", flex: 1, minHeight: 0, maxHeight: "60vh", overflowY: "auto", overscrollBehavior: "contain" }}>
            {entries.map((entry) => {
              const copy = locale === "en" ? entry.en : entry.es;
              return (
                <li key={entry.id} style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 4 }}>
                  <div className="tf-row" style={{ gap: 6 }}>
                    <span className="caption tf-num" style={{ color: "var(--text-3)" }}>{fmt(entry.date)}</span>
                    {freshIds.has(entry.id) && <Chip tone="bot">{t("new")}</Chip>}
                  </div>
                  <span className="item-title">{copy.title}</span>
                  <span className="body" style={{ color: "var(--text-2)" }}>{copy.body}</span>
                  {entry.href && (
                    <Link href={entry.href} onClick={() => setOpen(false)} className="label" style={{ color: "var(--text)", textDecoration: "underline", textUnderlineOffset: 3 }}>
                      {t("try")} →
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
