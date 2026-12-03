import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArrowLeft, ArrowRight, MessageSquare } from "lucide-react";
import { getAllPosts, getPostBySlug } from "@/lib/blog";
import { PostMeta } from "@/components/blog/PostMeta";
import { ButtonLink } from "@/components/ui/tourfy";
import { PUBLIC_DEFAULT_LOCALE } from "@/i18n/routing";
import { getLandingContent, whatsappLink } from "@/lib/landing/content";
import {
  BLOG_AUTHOR,
  BLOG_LOCALES,
  LOGO_URL,
  ORGANIZATION_ID,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  pageMetadata,
} from "@/lib/seo";

// Solo los slugs pre-renderizados existen; cualquier otro da 404.
export const dynamicParams = false;

// Posts solo en español: /en/blog/<slug> no se genera y da 404
export function generateStaticParams() {
  return getAllPosts().map((post) => ({ locale: "es", slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  // Los posts estan escritos en español, sin importar el idioma de la UI
  return pageMetadata({
    title: `${post.title} · Tourfy`,
    description: post.description,
    path: `/blog/${post.slug}`,
    lang: "es",
    locales: BLOG_LOCALES,
    type: "article",
    publishedTime: post.date,
    modifiedTime: post.updated,
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const t = await getTranslations("blog");
  const locale = await getLocale();
  const c = getLandingContent(PUBLIC_DEFAULT_LOCALE);

  // El nombre del archivo es el slug — convencion de content/blog/
  const { default: Content } = await import(`@/content/blog/${slug}.mdx`);

  const url = absoluteUrl(`/blog/${post.slug}`);
  const related = getAllPosts().filter((p) => p.slug !== post.slug);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.updated,
    inLanguage: "es",
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: LOGO_URL,
    author: BLOG_AUTHOR,
    publisher: {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: SITE_NAME,
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: LOGO_URL },
    },
  };

  return (
    <>
      <JsonLd data={articleJsonLd} />
      <article style={{ position: "relative", paddingTop: 48, paddingBottom: 96 }}>
        <div className="bl-read">
          <Link href="/blog" className="label bl-back">
            <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
            {t("back")}
          </Link>

          {/* Contenido en español: lang explicito para semantica/SEO
              independiente del idioma de la UI */}
          <div lang="es">
            <header className="lp-in" style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 28, paddingBottom: 32, borderBottom: "1px solid var(--border)" }}>
              <PostMeta
                date={post.date}
               
                locale={locale}
                readingLabel={t("readingTime", { minutes: post.readingMinutes })}
                byline={t("byline")}
              />
              <h1 className="bl-h1 bl-h1--post">{post.title}</h1>
              <p className="bl-lead">{post.description}</p>
            </header>

            <div className="bl-prose" style={{ marginTop: 40 }}>
              <Content />
            </div>
          </div>

          <aside className="tf-card bl-cta lp-reveal" style={{ marginTop: 72 }}>
            <p className="lp-h2" style={{ fontSize: 28, lineHeight: "34px", maxWidth: 480 }}>
              {t("ctaTitle")}
            </p>
            <p className="body-lg" style={{ margin: 0, color: "var(--text-2)", maxWidth: 480 }}>
              {t("ctaSub")}
            </p>
            <ButtonLink href={whatsappLink(c.whatsappText.contact)} external variant="primary" size="lg" icon={MessageSquare} style={{ marginTop: 6 }}>
              {t("ctaButton")}
            </ButtonLink>
          </aside>
        </div>

        {related.length > 0 && (
          <nav aria-labelledby="related-heading" className="bl-read" style={{ marginTop: 96 }}>
            <h2 id="related-heading" className="lp-h2" style={{ fontSize: 28, lineHeight: "34px", marginBottom: 24 }}>
              {t("related")}
            </h2>
            <div className="bl-grid" style={{ gridTemplateColumns: "1fr" }}>
              {related.map((p) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} className="tf-card bl-card lp-lift lp-reveal" style={{ minHeight: 0 }}>
                  <PostMeta date={p.date} locale={locale} readingLabel={t("readingTime", { minutes: p.readingMinutes })} />
                  <span lang="es" className="bl-card-title">
                    {p.title}
                  </span>
                  <span lang="es" className="body" style={{ color: "var(--text-2)" }}>
                    {p.description}
                  </span>
                  <span className="label bl-card-more">
                    {t("readMore")}
                    <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </nav>
        )}
      </article>
    </>
  );
}
