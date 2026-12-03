import fs from "fs";
import path from "path";
import matter from "gray-matter";

// Posts del blog: archivos .mdx versionados en el repo (content/blog/).
// Sin CMS ni tabla — cada post entra por PR como cualquier cambio de codigo.

const POSTS_DIR = path.join(process.cwd(), "content", "blog");

export interface PostMeta {
  slug: string;
  title: string;
  description: string;
  date: string; // ISO yyyy-mm-dd — fecha de publicacion
  // Fecha de la ultima edicion importante (frontmatter `updated`, opcional).
  // Sin `updated`, se toma la de publicacion. Alimenta el `lastmod` del
  // sitemap y el `dateModified` del JSON-LD: subirla al editar un post.
  updated: string;
  /** Minutos de lectura (200 palabras por minuto) */
  readingMinutes: number;
}

export function getAllPosts(): PostMeta[] {
  if (!fs.existsSync(POSTS_DIR)) return [];

  return fs
    .readdirSync(POSTS_DIR)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => {
      const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf8");
      const { data, content } = matter(raw);
      const words = content.split(/\s+/).filter(Boolean).length;
      return {
        slug: data.slug ?? file.replace(/\.mdx$/, ""),
        title: data.title ?? "",
        description: data.description ?? "",
        date: data.date ?? "",
        updated: data.updated ?? data.date ?? "",
        readingMinutes: Math.max(1, Math.round(words / 200)),
      } satisfies PostMeta;
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPostBySlug(slug: string): PostMeta | undefined {
  return getAllPosts().find((post) => post.slug === slug);
}
