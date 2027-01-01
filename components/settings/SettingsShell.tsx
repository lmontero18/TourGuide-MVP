"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { Bell, Bot, CreditCard, Globe, Mail, MessageCircle, Settings } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { hasFeature, type FeatureKey } from "@/lib/features";
import { Icon, PageHeader, Tabs } from "@/components/ui/tourfy";

const TABS = [
  { key: "general", href: "/settings", icon: Settings },
  { key: "bot", href: "/settings/bot", feature: "botGreeting", icon: Bot },
  { key: "whatsapp", href: "/settings/whatsapp", icon: MessageCircle },
  { key: "webChat", href: "/settings/web-chat", feature: "webChat", icon: Globe },
  { key: "emails", href: "/settings/emails", icon: Mail },
  { key: "notifications", href: "/settings/notifications", feature: "notifications", icon: Bell },
  { key: "billing", href: "/settings/billing", icon: CreditCard },
] as const satisfies { key: string; href: string; feature?: FeatureKey; icon: LucideIcon }[];

interface SettingsShellProps {
  children: React.ReactNode;
  /** Barra de guardar pegada abajo (General) */
  footer?: React.ReactNode;
}

// Estructura comun de Configuracion (16-20): titulo, menu lateral por ruta y
// el contenido a la derecha. Cada seccion es su propia ruta (con su
// loading.tsx), asi el link se puede compartir y el back funciona. En el
// celular el menu lateral pasa a pestañas arriba.
export default function SettingsShell({ children, footer }: SettingsShellProps) {
  const t = useTranslations("dashboard.settings");
  const pathname = usePathname();
  const { featureFlags } = useAuth();
  const tabs = TABS.filter((tab) => !("feature" in tab) || hasFeature(featureFlags, tab.feature));
  const active = tabs.find((tab) => tab.href === pathname)?.key ?? "general";

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <div className="tf-page" style={{ flex: 1 }}>
        <PageHeader title={t("title")} description={t("subtitle")} />
        <Tabs
          className="tf-mobile-only"
          label={t("sectionsLabel")}
          value={active}
          items={tabs.map((tab) => ({ key: tab.key, href: tab.href, label: t(`tabs.${tab.key}`) }))}
        />
        <div className="tf-settings">
          <nav className="tf-nav tf-hide-sm" aria-label={t("sectionsLabel")}>
            {tabs.map((tab) => (
              <Link key={tab.key} href={tab.href} className="tf-nav-item" aria-current={tab.key === active ? "page" : undefined}>
                <Icon icon={tab.icon} />
                {t(`tabs.${tab.key}`)}
              </Link>
            ))}
          </nav>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>{children}</div>
        </div>
      </div>
      {footer}
    </div>
  );
}

// Barra de guardar pegada abajo (16-Configuracion).
export function SaveBar({ note, children }: { note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="tf-savebar">
      <span className="caption tf-savebar-note" style={{ color: "var(--text-3)", marginRight: "auto" }}>{note}</span>
      {children}
    </div>
  );
}
