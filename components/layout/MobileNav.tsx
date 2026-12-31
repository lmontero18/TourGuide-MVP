"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Ellipsis, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useConversationsContext } from "@/components/providers/ConversationsProvider";
import FeedbackDialog, { FeedbackMenuItem } from "@/components/feedback/FeedbackButton";
import ThemeToggle from "@/components/layout/ThemeToggle";
import type { AppTheme } from "@/components/layout/theme";
import { activeNavHref, isNavLocked, navLabel, unreadFor, visibleNavItems } from "@/components/layout/Sidebar";
import { Badge, Icon } from "@/components/ui/tourfy";

// Navegacion del celular (hasta 820 px, donde se oculta el menu lateral):
// barra fija abajo con las 4 secciones principales y "Mas" con el resto, el
// tema y los comentarios.
const PRIMARY = 4;

export default function MobileNav({ theme }: { theme: AppTheme }) {
  const pathname = usePathname();
  const t = useTranslations("dashboard.sidebar");
  const { role, featureFlags } = useAuth();
  const { unread } = useConversationsContext();
  // Abierto "en" una ruta: al navegar se cierra solo, sin efecto.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const moreOpen = openAt === pathname;
  const setMoreOpen = (open: boolean) => setOpenAt(open ? pathname : null);

  const items = visibleNavItems(role, featureFlags);
  // Negocios va en "Mas": no le quita el lugar de la barra a Leads.
  const main = items.filter((item) => item.key !== "businessConversations");
  const primary = main.slice(0, PRIMARY);
  const rest = [...items.filter((item) => item.key === "businessConversations"), ...main.slice(PRIMARY)];
  const active = activeNavHref(items, pathname);
  const restNews = rest.reduce((sum, item) => sum + unreadFor(item.key, unread), 0);
  const restActive = rest.some((item) => item.href === active);

  return (
    <>
      {moreOpen && <div className="tf-mobile-only tf-overlay tf-overlay--fixed" style={{ zIndex: 40 }} onClick={() => setMoreOpen(false)} aria-hidden />}
      {moreOpen && (
        <div
          role="menu"
          aria-label={t("more")}
          className="tf-menu tf-mobile-only"
          style={{ position: "fixed", left: 12, right: 12, zIndex: 50, bottom: "calc(56px + env(safe-area-inset-bottom) + 8px)" }}
        >
          {rest.map((item) => (
            <Link key={item.href} href={item.href} role="menuitem" className="tf-menu-item" aria-current={item.href === active ? "page" : undefined} style={{ minHeight: 44 }}>
              <Icon icon={item.icon} />
              {t(navLabel(item.key, featureFlags))}
              {unreadFor(item.key, unread) > 0 && (
                <Badge attention className="ml-auto">{unreadFor(item.key, unread) > 99 ? "99+" : unreadFor(item.key, unread)}</Badge>
              )}
              {isNavLocked(item, featureFlags) && <Icon icon={Lock} small className="ml-auto" />}
            </Link>
          ))}
          <div className="tf-menu-sep" />
          <FeedbackMenuItem
            onClick={() => {
              setMoreOpen(false);
              setFeedbackOpen(true);
            }}
          />
          <div style={{ display: "flex", justifyContent: "flex-end", padding: 4 }}>
            <ThemeToggle initial={theme} />
          </div>
        </div>
      )}
      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <nav aria-label={t("menu")} className="tf-mobile-nav tf-mobile-only">
        {primary.map((item) => (
          <Link key={item.href} href={item.href} className="tf-mobile-tab" aria-current={item.href === active ? "page" : undefined}>
            <span style={{ position: "relative", display: "inline-flex" }}>
              <Icon icon={item.icon} />
              {unreadFor(item.key, unread) > 0 && (
                <Badge attention className="tf-mobile-badge">
                  {unreadFor(item.key, unread) > 99 ? "99+" : unreadFor(item.key, unread)}
                </Badge>
              )}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 2, maxWidth: "100%", overflow: "hidden" }}>
              {/* Nombre corto donde el largo no entra en la barra (Chats, Tours) */}
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {t.has(`short.${item.key}`) ? t(`short.${item.key}`) : t(item.key)}
              </span>
              {isNavLocked(item, featureFlags) && <Icon icon={Lock} small />}
            </span>
          </Link>
        ))}
        <button
          type="button"
          className="tf-mobile-tab"
          onClick={() => setMoreOpen(!moreOpen)}
          aria-expanded={moreOpen}
          aria-haspopup="menu"
          aria-current={restActive ? "page" : undefined}
        >
          {/* Lo nuevo de negocios se ve sin abrir "Mas" */}
          <span style={{ position: "relative", display: "inline-flex" }}>
            <Icon icon={Ellipsis} />
            {restNews > 0 && <Badge attention className="tf-mobile-badge">{restNews > 99 ? "99+" : restNews}</Badge>}
          </span>
          {t("more")}
        </button>
      </nav>
    </>
  );
}
