import Link from "next/link";
import { ArrowRight, Globe, MapPin, MessageSquare } from "lucide-react";
import { ButtonLink, Chip, Icon, buttonClassName } from "@/components/ui/tourfy";
import type { Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/routing";
import { BLOG_PATH, LOGIN_PATH, whatsappLink, type LandingContent } from "@/lib/landing/content";
import { LocaleLink } from "./LocaleLink";
import { MobileMenu } from "./MobileMenu";
import { SHOW_PRICING } from "./Pricing";
import { ThemeToggle } from "./ThemeToggle";
import type { LandingTheme } from "./theme";

interface Props {
  c: LandingContent;
  locale: Locale;
}

interface HeaderProps extends Props {
  theme: LandingTheme;
  /** Prefijo de las anclas (#precios...): "" en la landing, la home en otras paginas (blog) */
  anchorBase?: string;
}

export function AnnouncementBar({ c }: Props) {
  return (
    <div
      style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, padding: "8px 16px", background: "var(--surface-1)", borderBottom: "1px solid var(--border)" }}
    >
      <Chip tone="bot">{c.announcement.tag}</Chip>
      <span className="body lp-ann-text" style={{ color: "var(--text-2)" }}>
        {c.announcement.text}
      </span>
      <a
        href={whatsappLink(c.whatsappText.contact)}
        target="_blank"
        rel="noopener noreferrer"
        className="label lp-text-link"
        style={{ display: "inline-flex", gap: 4, alignItems: "center" }}
      >
        {c.announcement.link}
        <Icon icon={ArrowRight} small />
      </a>
    </div>
  );
}

export function Header({ c, locale, theme, anchorBase = "" }: HeaderProps) {
  const otherLocale: Locale = locale === "es" ? "en" : "es";
  const home = localizedPath("/", locale);
  const otherHome = localizedPath("/", otherLocale);
  const links = [
    { href: `${anchorBase}#caracteristicas`, label: c.nav.features },
    { href: `${anchorBase}#como-funciona`, label: c.nav.how },
    ...(SHOW_PRICING ? [{ href: `${anchorBase}#precios`, label: c.nav.pricing }] : []),
    { href: `${anchorBase}#preguntas`, label: c.nav.faq },
  ];

  return (
    <header
      className="lp-wrap lp-head"
      style={{ maxWidth: 1280, position: "relative", zIndex: 20, display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)", alignItems: "center", gap: 32, height: 72 }}
    >
      <Link
        href={home}
        aria-label={c.nav.home}
        className="lp-text-link"
        style={{ display: "flex", alignItems: "center", gap: 8, justifySelf: "start", gridColumn: 1 }}
      >
        <span className="tf-brand-logo" style={{ background: "var(--accent)", color: "var(--on-accent)" }}>
          <Icon icon={MapPin} small />
        </span>
        <span style={{ font: "600 18px/24px var(--font-sans)", letterSpacing: "-0.01em" }}>Tourfy</span>
      </Link>

      <nav className="lp-nav label" aria-label={c.nav.label} style={{ display: "flex", gap: 24, justifyContent: "center", gridColumn: 2 }}>
        {links.map((l) => (
          <a key={l.href} href={l.href}>
            {l.label}
          </a>
        ))}
        <Link href={BLOG_PATH}>{c.nav.blog}</Link>
      </nav>

      <div style={{ display: "flex", gap: 8, justifySelf: "end", gridColumn: 3 }}>
        <ThemeToggle initial={theme} variant="button" toLight={c.nav.themeToLight} toDark={c.nav.themeToDark} className="lp-hide-sm" />
        <LocaleLink
          href={otherHome}
          locale={otherLocale}
          label={c.nav.switchLanguage}
          className={buttonClassName({ variant: "ghost", className: "lp-hide-sm" })}
        >
          <Icon icon={Globe} />
          {c.nav.languageShort}
        </LocaleLink>
        <ButtonLink href={LOGIN_PATH} variant="secondary" className="lp-hide-sm">
          {c.nav.login}
        </ButtonLink>
        <ButtonLink href={whatsappLink(c.whatsappText.contact)} external variant="primary" icon={MessageSquare}>
          {c.nav.contact}
        </ButtonLink>
        <MobileMenu openLabel={c.nav.openMenu} closeLabel={c.nav.closeMenu} menuLabel={c.nav.menuLabel}>
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
          <Link href={BLOG_PATH}>{c.nav.blog}</Link>
          <div className="lp-menu-sep" />
          <Link href={LOGIN_PATH}>{c.nav.login}</Link>
          <LocaleLink href={otherHome} locale={otherLocale} label={c.nav.switchLanguage}>
            <Icon icon={Globe} />
            {c.nav.otherLanguage}
          </LocaleLink>
          <ThemeToggle initial={theme} variant="menu" toLight={c.nav.themeToLight} toDark={c.nav.themeToDark} />
        </MobileMenu>
      </div>
    </header>
  );
}
