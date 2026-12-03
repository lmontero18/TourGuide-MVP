import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { getAllPosts } from "@/lib/blog";
import { PostMeta } from "@/components/blog/PostMeta";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  BLOG_AUTHOR,
  BLOG_LOCALES,
  ORGANIZATION_ID,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  pageMetadata,
} from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("blog");
  return pageMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/blog",
    lang: "es",
    locales: BLOG_LOCALES,
  });
}

export default async function BlogPage() {
  const t = await getTranslations("blog");
  const locale = await getLocale();
  const posts = getAllPosts();

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": absoluteUrl("/blog"),
    url: absoluteUrl("/blog"),
    name: t("metaTitle"),
    description: t("metaDescription"),
    publisher: { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE_NAME, url: SITE_URL },
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: absoluteUrl(`/blog/${post.slug}`),
      datePublished: post.date,
      dateModified: post.updated,
      author: BLOG_AUTHOR,
    })),
  };

  return (
    <>
      <JsonLd data={blogJsonLd} />
      <section className="bl-wrap" style={{ position: "relative", paddingTop: 64, paddingBottom: 48 }}>
        <div className="lp-in" style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 720 }}>
          <span className="overline lp-overline">{t("label")}</span>
          <h1 className="bl-h1">{t("title")}</h1>
          <p className="bl-lead">{t("sub")}</p>
        </div>
      </section>

      <section className="bl-wrap" aria-label={t("label")} style={{ paddingBottom: 112 }}>
        <div className="bl-grid">
          {posts.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="tf-card bl-card lp-lift lp-reveal">
              <PostMeta date={post.date} locale={locale} readingLabel={t("readingTime", { minutes: post.readingMinutes })} />
              {/* Los posts estan escritos en español: lang explicito para
                  semantica/SEO cuando la UI esta en otro idioma */}
              <h2 lang="es" className="bl-card-title">
                {post.title}
              </h2>
              <p lang="es" className="body" style={{ margin: 0, color: "var(--text-2)" }}>
                {post.description}
              </p>
              <span className="label bl-card-more">
                {t("readMore")}
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
