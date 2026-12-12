import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Bell, MapPin } from "lucide-react";
import { TourfyTheme } from "@/components/ui/tourfy/TourfyTheme";
import { LANDING_THEME_COOKIE, parseLandingTheme } from "@/components/landing/theme";
import { WHATSAPP_URL } from "@/lib/landing/content";
import "./auth.css";

// Login, recuperar y crear contraseña. Mismo tema que la landing (cookie del
// boton de la landing, oscuro por defecto): de noche la ilustracion con luna,
// de dia la de atardecer, cada una con su texto.
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const theme = parseLandingTheme((await cookies()).get(LANDING_THEME_COOKIE)?.value);
  const night = theme === "dark";
  const t = await getTranslations("auth.panel");

  return (
    <TourfyTheme theme={theme}>
      <div className="au-root">
        <div className="au-main">
          <Link href="/" className="au-logo">
            <span className="au-logo-mark" aria-hidden>
              <MapPin className="tf-ic" />
            </span>
            Tourfy
          </Link>

          <main className="au-center">
            <div className="au-form-wrap">{children}</div>
          </main>

          <footer className="au-footer">
            <span>{t("copyright", { year: new Date().getFullYear() })}</span>
            <nav>
              <Link href="/terms">{t("terms")}</Link>
              <Link href="/privacy">{t("privacy")}</Link>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                {t("support")}
              </a>
            </nav>
          </footer>
        </div>

        <aside className="au-aside" aria-hidden>
          <Image
            src={night ? "/auth/login-noche.jpg" : "/auth/login-dia.jpg"}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 48vw, 0px"
            className="au-aside-img"
          />
          <div className="au-aside-shade" />
          <div className="au-aside-body">
            <div className="au-card">
              <div className="au-card-head">
                <span className="au-avatar">SR</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="au-card-name">{t("cardName")}</div>
                  <div className="au-card-time">{night ? t("cardTimeDark") : t("cardTimeLight")}</div>
                </div>
                <span className="tf-chip tf-chip--listo">
                  <span className="tf-chip-dot" />
                  {t("cardStage")}
                </span>
              </div>
              <div className="au-card-note">
                <Bell className="tf-ic-sm" />
                {t("cardText")}
              </div>
            </div>
            <p className="au-aside-title">{night ? t("titleDark") : t("titleLight")}</p>
            <p className="au-aside-sub">{t("sub")}</p>
          </div>
        </aside>
      </div>
    </TourfyTheme>
  );
}
