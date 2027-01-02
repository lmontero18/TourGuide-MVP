"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  CalendarDays,
  ChartColumn,
  ChartNoAxesColumn,
  Contact,
  FileText,
  Handshake,
  Lock,
  LogOut,
  MessageCircle,
  MessageSquare,
  Settings,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useDismiss, useFixedMenu } from "@/hooks/useDismiss";
import { useOrganization } from "@/hooks/useOrganization";
import { useConversationsContext } from "@/components/providers/ConversationsProvider";
import FeedbackDialog from "@/components/feedback/FeedbackButton";
import NotificationBell from "@/components/notifications/NotificationBell";
import WhatsNew from "@/components/layout/WhatsNew";
import ThemeToggle from "@/components/layout/ThemeToggle";
import type { AppTheme } from "@/components/layout/theme";
import { Avatar, Badge, Icon, Segmented } from "@/components/ui/tourfy";
import { hasFeature, hasProFeature, type FeatureKey, type OrgFeatureFlags, type ProFeature } from "@/lib/features";
import { orgInitials, orgLogoUrl } from "@/lib/orgLogo";
import { reviewReasons } from "@/lib/tours/review";
import { logout } from "@/app/(auth)/login/actions";
import { setLocale } from "@/app/actions/locale";
import { LOCALES, type Locale } from "@/i18n/config";

type NavSection = "work" | "business" | "bot" | "account";

interface NavItem {
  key: string;
  href: string;
  icon: LucideIcon;
  section: NavSection;
  adminOnly?: boolean;
  // Con este flag tambien la ven los agentes, aunque sea adminOnly.
  agentFeature?: FeatureKey;
  feature?: FeatureKey;
  // Solo Pro: en Starter se ve con candado y abre la pantalla con el candado.
  proFeature?: ProFeature;
  // Lo unico que ve el owner (dueño): Metricas.
  ownerVisible?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "conversations", href: "/conversations", icon: MessageSquare, section: "work" },
  // Agencias, proveedores y socios: su propia bandeja (antes era una pestaña).
  { key: "businessConversations", href: "/conversations/business", icon: Handshake, section: "work", feature: "businessContacts" },
  { key: "leads", href: "/leads", icon: ChartNoAxesColumn, section: "work", proFeature: "leadsBoard" },
  { key: "customers", href: "/customers", icon: Contact, section: "work", feature: "customers", proFeature: "customers" },
  { key: "bookings", href: "/bookings", icon: CalendarDays, section: "work", feature: "bookings", proFeature: "bookings" },
  { key: "metrics", href: "/metrics", icon: ChartColumn, section: "business", adminOnly: true, ownerVisible: true },
  // Los agentes la ven en solo lectura; editar es solo del admin (CODE-200).
  { key: "tours", href: "/tours", icon: BookOpen, section: "bot" },
  { key: "templates", href: "/templates", icon: FileText, section: "bot", adminOnly: true, agentFeature: "quickReplies" },
  { key: "agents", href: "/settings/agents", icon: Users, section: "account", adminOnly: true },
  { key: "settings", href: "/settings", icon: Settings, section: "account", adminOnly: true },
];

const SECTIONS: { key: NavSection; label: string }[] = [
  { key: "work", label: "sectionWork" },
  { key: "business", label: "sectionBusiness" },
  { key: "bot", label: "sectionBot" },
  { key: "account", label: "sectionAccount" },
];

const LOCALE_LABELS: Record<Locale, string> = { es: "Español", en: "English" };

// Con negocios aparte, "Conversaciones" pasa a "Conversaciones de clientes".
export function navLabel(key: string, featureFlags: OrgFeatureFlags | null) {
  return key === "conversations" && hasFeature(featureFlags, "businessContacts") ? "conversationsClients" : key;
}

// En Starter, los items de Pro siguen en el menu con un candado (CODE-202).
export function isNavLocked(item: NavItem, featureFlags: OrgFeatureFlags | null) {
  return !!item.proFeature && !hasProFeature(featureFlags, item.proFeature);
}

// Numero de cada bandeja del menu: clientes y negocios por separado.
export function unreadFor(key: string, unread: { customers: number; business: number }) {
  return key === "conversations" ? unread.customers : key === "businessConversations" ? unread.business : 0;
}

// Items que ve el usuario: los de admin solo para admins y los de un feature
// solo si su org lo tiene.
export function visibleNavItems(role: string | null, featureFlags: OrgFeatureFlags | null) {
  if (role === "owner") return NAV_ITEMS.filter((item) => item.ownerVisible);
  return NAV_ITEMS.filter(
    (item) => (!item.adminOnly || role !== "agent" || (!!item.agentFeature && hasFeature(featureFlags, item.agentFeature))) &&
      (!item.feature || hasFeature(featureFlags, item.feature)),
  );
}

// Item activo = el href mas largo que matchee. /settings/agents cae tambien
// bajo /settings, y sin esto se marcarian los dos.
export function activeNavHref(items: NavItem[], pathname: string) {
  return items
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(href + "/"))
    .sort((a, b) => b.length - a.length)[0];
}

export function initialsOf(name: string | null | undefined, email: string | null | undefined): string {
  if (name?.trim()) return orgInitials(name);
  if (email) return email.slice(0, 2).toUpperCase();
  return "?";
}

// Menu lateral (screens/*.html, .tf-side): marca de la agencia, secciones
// Trabajo / Negocio / Tu bot / Cuenta, usuario, tema y avisos al pie.
export default function Sidebar({ theme }: { theme: AppTheme }) {
  const pathname = usePathname();
  const t = useTranslations("dashboard.sidebar");
  const tLock = useTranslations("dashboard.proLock");
  const { role, featureFlags, orgName, orgLogoPath } = useAuth();
  const { unread } = useConversationsContext();
  const tFeedback = useTranslations("dashboard.feedback");
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const isAdmin = role === "admin";
  // Tours sin precio: el bot no los puede cotizar (mismo dato que la alerta de
  // Tours). La org ya la comparten Tours y Configuracion (react-query).
  const { data: org } = useOrganization();
  const noPrice = isAdmin ? (org?.tours ?? []).filter((tour) => reviewReasons(tour).includes("noPrice")).length : 0;

  const branded = hasFeature(featureFlags, "orgBranding") && !!orgName;
  // El logo es Pro (CODE-207): en Starter van las iniciales.
  const logoUrl = hasProFeature(featureFlags, "branding") ? orgLogoUrl(orgLogoPath) : null;
  // Mientras carga el rol (null) se muestran todos: ocultarlos haria parpadear
  // el menu a cada admin. El proxy igual bloquea las rutas para agentes.
  const items = visibleNavItems(role, featureFlags);
  const active = activeNavHref(items, pathname);

  const badgeFor = (key: string) => {
    const news = unreadFor(key, unread);
    if (news > 0) return <Badge attention>{news > 99 ? "99+" : news}</Badge>;
    if (key === "tours" && noPrice > 0)
      return (
        <Badge>
          <span aria-hidden="true">{noPrice}</span>
          <span className="tf-sr">{t("toursNoPrice", { count: noPrice })}</span>
        </Badge>
      );
    return null;
  };

  return (
    <nav className="tf-side tf-hide-sm" aria-label={t("nav")} style={{ flex: "none", height: "100%", overflowY: "auto" }}>
      <div className="tf-brand">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- logo subido por la agencia, URL publica de Supabase
          <img src={logoUrl} alt="" className="tf-brand-logo" style={{ objectFit: "contain", background: "var(--surface-2)" }} />
        ) : (
          <div className="tf-brand-logo" aria-hidden="true">
            {branded ? orgInitials(orgName) : "T"}
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <div className="tf-brand-name" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {branded ? orgName : "Tourfy"}
          </div>
        </div>
      </div>

      {SECTIONS.map((section) => {
        const sectionItems = items.filter((item) => item.section === section.key);
        if (!sectionItems.length) return null;
        return (
          <div key={section.key} className="tf-nav">
            <div className="tf-nav-label">{t(section.label)}</div>
            {sectionItems.map((item) => {
              const locked = isNavLocked(item, featureFlags);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="tf-nav-item"
                  aria-current={item.href === active ? "page" : undefined}
                >
                  <Icon icon={item.icon} />
                  {/* Una sola linea: en pantallas chicas el texto se corta con "…" en vez de partirse. */}
                  <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {t(navLabel(item.key, featureFlags))}
                  </span>
                  {locked && (
                    <span title={tLock("menuLocked")} style={{ display: "inline-flex", color: "var(--text-3)" }}>
                      <Icon icon={Lock} small />
                      <span className="tf-sr">{tLock("menuLocked")}</span>
                    </span>
                  )}
                  {badgeFor(item.key)}
                </Link>
              );
            })}
          </div>
        );
      })}

      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
        {/* Comentarios para el equipo de Tourfy: a la vista, no escondido en el menu del usuario */}
        <div className="tf-nav" style={{ paddingBottom: 0 }}>
          <button type="button" className="tf-nav-item" onClick={() => setFeedbackOpen(true)}>
            <Icon icon={MessageCircle} />
            {tFeedback("button")}
          </button>
        </div>
        <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 4, padding: 8, borderTop: "1px solid var(--border)" }}>
          <UserMenu />
          <ThemeToggle initial={theme} />
          {/* El owner (dueño) solo mira Metricas: sin novedades ni avisos */}
          {role !== "owner" && <WhatsNew />}
          {role !== "owner" && <NotificationBell />}
        </div>
        {branded && (
          <a href="https://www.tourfy.app" target="_blank" rel="noopener noreferrer" className="tf-powered" style={{ marginTop: 0, textDecoration: "none" }}>
            {t("poweredBy")}
          </a>
        )}
      </div>
    </nav>
  );
}

// Usuario al pie del menu: abre hacia arriba con idioma y salir.
export function UserMenu() {
  const t = useTranslations("dashboard.topbar");
  const tAgents = useTranslations("dashboard.agents");
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const locale = useLocale() as Locale;
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [isPending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  // El menu lateral tiene overflow: un menu absoluto de 240 px se cortaba en el
  // borde derecho. Fixed lo saca del recorte (en el celular el CSS lo devuelve a absoluto).
  const pop = useFixedMenu(ref, open, close, "above", 240);

  const name = profile?.full_name || profile?.email || t("userFallback");
  const roleLabel =
    profile?.role === "admin" ? tAgents("admin") : profile?.role === "owner" ? tAgents("owner") : profile?.role ? tAgents("agent") : null;

  return (
    <div ref={ref} style={{ position: "relative", flex: 1, minWidth: 0 }}>
      <button
        type="button"
        className="tf-nav-item"
        style={{ width: "100%", boxSizing: "border-box", padding: "0 4px" }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`${t("account")}: ${name}`}
        onClick={() => {
          if (!open) pop.place();
          setOpen((v) => !v);
        }}
      >
        <Avatar>{initialsOf(profile?.full_name, profile?.email)}</Avatar>
        <span className="label tf-user-name" style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-2)" }}>
          {name}
        </span>
      </button>
      {open && (
        <div className="tf-menu" role="menu" style={{ ...pop.style, width: 240 }}>
          <div style={{ padding: "8px 8px 4px", display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
            <span className="item-title" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{name}</span>
            {profile?.email && profile.full_name && (
              <span className="caption" style={{ color: "var(--text-3)", overflow: "hidden", textOverflow: "ellipsis" }}>{profile.email}</span>
            )}
            {roleLabel && <span className="caption" style={{ color: "var(--text-3)" }}>{roleLabel}</span>}
          </div>
          <div className="tf-menu-sep" />
          <div style={{ padding: "4px 8px 8px", display: "flex", flexDirection: "column", gap: 6 }}>
            <span className="tf-field-help">{t("language")}</span>
            <Segmented
              label={t("language")}
              value={locale}
              options={LOCALES.map((l) => ({ value: l, label: LOCALE_LABELS[l] }))}
              onChange={(next) => {
                if (next === locale || isPending) return;
                startTransition(() => setLocale(next));
              }}
            />
          </div>
          <div className="tf-menu-sep" />
          <form
            action={async () => {
              setLoggingOut(true);
              // Otro usuario en esta pestaña no debe ver datos de la cache.
              queryClient.clear();
              await logout();
            }}
          >
            <button type="submit" role="menuitem" disabled={loggingOut} className="tf-menu-item tf-menu-item--danger" style={{ width: "100%", boxSizing: "border-box" }}>
              <Icon icon={LogOut} />
              {loggingOut ? t("signingOut") : t("signOut")}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
