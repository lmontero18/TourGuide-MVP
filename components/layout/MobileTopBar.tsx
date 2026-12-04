"use client";

import { useTranslations } from "next-intl";
import { useAuth } from "@/hooks/useAuth";
import NotificationBell from "@/components/notifications/NotificationBell";
import WhatsNew from "@/components/layout/WhatsNew";
import { UserMenu } from "@/components/layout/Sidebar";
import { hasFeature } from "@/lib/features";

// Celular: arriba la agencia, el usuario (idioma, salir) y los avisos, que en
// la compu estan al pie del menu lateral.
export default function MobileTopBar() {
  const t = useTranslations("dashboard.sidebar");
  const { role, featureFlags, orgName } = useAuth();
  const branded = hasFeature(featureFlags, "orgBranding") && !!orgName;
  return (
    <div className="tf-topbar tf-mobile-only">
      <span className="tf-brand-name" style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {branded ? orgName : "Tourfy"}
      </span>
      {role !== "owner" && <WhatsNew />}
      {role !== "owner" && <NotificationBell />}
      <div style={{ flex: "none", display: "flex" }} aria-label={t("menu")}>
        <UserMenu />
      </div>
    </div>
  );
}
