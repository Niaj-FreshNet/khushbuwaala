import type { MetadataRoute } from "next";
import { collections } from "@/config/collections";
import { FAMILY_PAGES, NOTE_PAGES } from "@/config/scentPages";
import { siteConfig } from "@/config/site";
import { apiFetch } from "@/lib/apiFetch";
import { fetchBlogSlugs, scentGuideOpen } from "@/lib/blog";

const BASE_URL = siteConfig.url;
const API = process.env.NEXT_PUBLIC_API_URL;

export const revalidate = 3600;

type SitemapProduct = { slug: string; updatedAt?: string | null };

/** Every published product. Uses the discovery list; falls back to the paged product list. */
async function getProducts(): Promise<SitemapProduct[]> {
  try {
    const res = await apiFetch(`${API}/discover/sitemap`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const body = await res.json();
      if (Array.isArray(body?.data?.products)) return body.data.products;
    }
  } catch {
    // fall through to the older endpoint
  }

  const products: SitemapProduct[] = [];
  try {
    for (let page = 1; page <= 50; page++) {
      const res = await apiFetch(`${API}/products/get-all-products?limit=100&page=${page}`, { next: { revalidate: 3600 } });
      if (!res.ok) break;
      const body = await res.json();
      const rows: SitemapProduct[] = Array.isArray(body?.data) ? body.data : [];
      products.push(...rows.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt })));
      if (page >= (body?.meta?.totalPage ?? 1)) break;
    }
  } catch {
    // a sitemap without products is still valid
  }
  return products;
}

/** Collection pages that currently have products (empty ones are left out until they are stocked). */
async function getLiveCategoryIds(): Promise<Set<string> | null> {
  try {
    const res = await apiFetch(`${API}/discover/sitemap`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const body = await res.json();
    const categories: { id: string }[] = body?.data?.categories ?? [];
    return new Set(categories.map((c) => c.id));
  } catch {
    return null;
  }
}

/**
 * A page that has a Bangla version (/bn/...) gets two entries, each listing both languages, so
 * search engines pair them. English-only pages (about, policies, blog) keep one entry.
 */
function withBangla(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  return entries.flatMap((e) => {
    const path = e.url.slice(BASE_URL.length) || "/";
    const bn = `${BASE_URL}/bn${path === "/" ? "" : path}`;
    const alternates = { languages: { en: e.url, bn, "x-default": e.url } };
    return [
      { ...e, alternates },
      { ...e, url: bn, alternates },
    ];
  });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [products, blogs, liveCategories, guideOpen] = await Promise.all([getProducts(), fetchBlogSlugs(), getLiveCategoryIds(), scentGuideOpen()]);

  const collectionPages: MetadataRoute.Sitemap = Object.values(collections)
    .filter((c) => {
      const categories: readonly string[] = "locked" in c && c.locked && "category" in c.locked ? c.locked.category ?? [] : [];
      return !categories.length || !liveCategories || categories.some((id) => liveCategories.has(id));
    })
    .map((c) => ({
      url: `${BASE_URL}${c.basePath}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: c.basePath === "/shop" ? 0.9 : 0.8,
    }));

  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${BASE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    // the journal is listed only while it has published articles
    ...(blogs.length > 0 ? [{ url: `${BASE_URL}/blog`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 }] : []),
    ...(guideOpen ? [{ url: `${BASE_URL}/ai`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 }] : []),
    { url: `${BASE_URL}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${BASE_URL}/track-order`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/shipping-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/refund-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/exchange-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/privacy-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/terms-conditions`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const productPages: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${BASE_URL}/product/${p.slug}`,
    lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  // a post with a Bangla version gets both addresses, paired; an English-only post keeps one
  const blogEntry = (b: { slug: string; updatedAt: string }) => ({
    url: `${BASE_URL}/blog/${b.slug}`,
    lastModified: b.updatedAt ? new Date(b.updatedAt) : now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  });
  const blogPages: MetadataRoute.Sitemap = [
    ...withBangla(blogs.filter((b) => b.hasBn).map(blogEntry)),
    ...blogs.filter((b) => !b.hasBn).map(blogEntry),
  ];

  // scent-family and note landing pages (each has its own wording; thin ones mark themselves noindex)
  const scentPages: MetadataRoute.Sitemap = [
    ...Object.keys(FAMILY_PAGES).map((id) => `${BASE_URL}/scents/${id}`),
    ...Object.keys(NOTE_PAGES).map((id) => `${BASE_URL}/notes/${id}`),
  ].map((url) => ({ url, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 }));

  const bilingual = new Set([BASE_URL, `${BASE_URL}/ai`, `${BASE_URL}/contact`, `${BASE_URL}/track-order`, ...(blogs.some((b) => b.hasBn) ? [`${BASE_URL}/blog`] : [])]);
  return [
    ...withBangla(staticPages.filter((e) => bilingual.has(e.url))),
    ...staticPages.filter((e) => !bilingual.has(e.url)),
    ...withBangla([...collectionPages, ...scentPages, ...productPages]),
    ...blogPages,
  ];
}
