// Blog data for the shop: what the API returns, the fetchers (server side) and small pure helpers.
import { apiFetch } from "@/lib/apiFetch";
import type { DiscoveryItem } from "@/lib/discovery";
import { localizePath, type Locale } from "@/i18n/config";

const API = process.env.NEXT_PUBLIC_API_URL;

export const BLOG_CATEGORY_IDS = ["GUIDE", "ATTAR", "OCCASION", "INSPIRED", "CARE"] as const;
export type BlogCategory = (typeof BLOG_CATEGORY_IDS)[number];
export const isBlogCategory = (v: unknown): v is BlogCategory => typeof v === "string" && (BLOG_CATEGORY_IDS as readonly string[]).includes(v);

export type Faq = { question: string; answer: string };

/** A post in lists and "keep reading" boxes (no body). */
export type BlogCard = {
  id: string;
  title: string;
  slug: string;
  imageUrl: string | null;
  imageAltText: string | null;
  category: string | null;
  excerpt: string;
  readMinutes: number;
  publishedAt: string;
  updatedAt: string;
  bn: { title: string | null; excerpt: string; readMinutes: number } | null;
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  content: string;
  imageUrl: string | null;
  imageAltText: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  keywords: string | null;
  category: string | null;
  faqs: Faq[];
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
  readMinutes: number;
  user?: { name: string; imageUrl?: string | null } | null;
  bn: {
    title: string | null;
    content: string | null;
    metaTitle: string | null;
    metaDescription: string | null;
    faqs: Faq[];
    readMinutes: number;
  } | null;
};

export type BlogPage = { blog: BlogPost; products: DiscoveryItem[]; relatedBlogs: BlogCard[]; preview: boolean };
export type BlogList = { data: BlogCard[]; meta: { page: number; limit: number; total: number; totalPage: number } };

export const BLOG_PAGE_SIZE = 9;

export async function fetchBlogList(page: number, category?: BlogCategory): Promise<BlogList | null> {
  try {
    const q = new URLSearchParams({ page: String(page), limit: String(BLOG_PAGE_SIZE) });
    if (category) q.set("category", category);
    const res = await apiFetch(`${API}/blog/get-all-blogs?${q}`, { next: { revalidate: 120 } });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export async function fetchBlog(slug: string, preview?: string): Promise<BlogPage | null> {
  try {
    const q = preview ? `?preview=${encodeURIComponent(preview)}` : "";
    const res = await apiFetch(
      `${API}/blog/get-blog/${encodeURIComponent(slug)}${q}`,
      preview ? { cache: "no-store" } : { next: { revalidate: 120 } },
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data?.blog ? (json.data as BlogPage) : null;
  } catch {
    return null;
  }
}

export async function fetchBlogSlugs(): Promise<{ slug: string; updatedAt: string; hasBn: boolean }[]> {
  try {
    const res = await apiFetch(`${API}/blog/slugs`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchBlogsForProduct(slug: string): Promise<BlogCard[]> {
  try {
    const res = await apiFetch(`${API}/blog/for-product/${encodeURIComponent(slug)}`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

/** Is the scent guide open to visitors? (Only then do posts link to it.) */
export async function scentGuideOpen(): Promise<boolean> {
  try {
    const res = await apiFetch(`${API}/consultant/config`, { next: { revalidate: 300 } });
    if (!res.ok) return false;
    const json = await res.json();
    return json?.data?.open === true;
  } catch {
    return false;
  }
}

/** The text of a post in the page's language: Bangla only when the post has a Bangla version. */
export function postText(post: BlogPost, locale: Locale) {
  const bn = locale === "bn" && post.bn?.title && post.bn?.content ? post.bn : null;
  return {
    translated: !!bn,
    title: bn?.title ?? post.title,
    content: bn?.content ?? post.content,
    metaTitle: bn ? bn.metaTitle || bn.title : post.metaTitle || post.title,
    metaDescription: bn ? bn.metaDescription : post.metaDescription,
    faqs: bn ? bn.faqs : post.faqs,
    readMinutes: bn ? bn.readMinutes : post.readMinutes,
  };
}

export const cardText = (card: BlogCard, locale: Locale) =>
  locale === "bn" && card.bn?.title
    ? { title: card.bn.title, excerpt: card.bn.excerpt, readMinutes: card.bn.readMinutes }
    : { title: card.title, excerpt: card.excerpt, readMinutes: card.readMinutes };

const decode = (s: string) =>
  s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");

export type TocItem = { id: string; text: string; level: 2 | 3 };

/**
 * Gives every h2/h3 in the body an id and lists them for the contents box. Done on the server, so
 * the links work before any script runs and the page does not redraw after loading.
 */
export function withHeadingIds(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Set<string>();
  const out = html.replace(/<(h[23])(\s[^>]*)?>([\s\S]*?)<\/\1>/gi, (_m, tag: string, attrs: string | undefined, inner: string) => {
    const text = decode(inner.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
    const cleanAttrs = (attrs ?? "").replace(/\sid\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i, "");
    if (!text) return `<${tag}${cleanAttrs}>${inner}</${tag}>`;
    const base = text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    toc.push({ id, text, level: tag.toLowerCase() === "h2" ? 2 : 3 });
    return `<${tag}${cleanAttrs} id="${id}">${inner}</${tag}>`;
  });
  return { html: out, toc };
}

/** On a Bangla page, links inside the article to shop pages go to their Bangla address. */
export const localizeLinks = (html: string, locale: Locale): string =>
  locale === "bn"
    ? html.replace(/href\s*=\s*("|')(\/[^"']*)\1/gi, (_m, q: string, path: string) => `href=${q}${localizePath(path, "bn")}${q}`)
    : html;

/** "5 December 2026" / "৫ ডিসেম্বর ২০২৬" style date (Bangla uses English digits, as on prices). */
export const formatPostDate = (iso: string, locale: Locale): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(locale === "bn" ? "bn-BD-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
};
