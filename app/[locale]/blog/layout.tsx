import { notFound } from "next/navigation";
import { PublicShell } from "@/components/landing/PublicShell";
import { PUBLIC_DEFAULT_LOCALE } from "@/i18n/routing";

// Blog con el mismo design system, header, footer y tema que la landing.
export default async function BlogLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  // Por ahora los posts existen solo en español: /en/blog no existe (404)
  // hasta que haya posts en ingles. Ver BLOG_LOCALES en lib/seo.ts.
  const { locale } = await params;
  if (locale !== PUBLIC_DEFAULT_LOCALE) notFound();

  return <PublicShell locale={PUBLIC_DEFAULT_LOCALE}>{children}</PublicShell>;
}
