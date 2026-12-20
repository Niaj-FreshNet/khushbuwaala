import type { MetadataRoute } from "next";
import { collections } from "@/config/collections";
import { FAMILY_PAGES, MIN_PRODUCTS_TO_INDEX, NOTE_PAGES } from "@/config/scentPages";
import { siteConfig } from "@/config/site";
import { apiFetch } from "@/lib/apiFetch";
import { fetchBlogSlugs, scentGuideOpen } from "@/lib/blog";

// The sitemap lists only pages that are meant for search results, built from the database:
// - every published product; its Bangla address only when the product has its own Bangla text
//   (otherwise /bn/product/... shows English and points Google to the English page);
// - collection pages that have products; scent and note pages with enough products to be indexed
//   (thinner ones mark themselves noindex, and a sitemap must not offer a noindex page);
// - blog posts, in Bangla too when the post has a Bangla version.
// Each page that exists in both languages gets two entries that name each other (hreflang).

const BASE_URL = siteConfig.url;
const API = process.env.NEXT_PUBLIC_API_URL;

export const revalidate = 3600;

type SitemapData = {
  products: { slug: string; updatedAt?: string | null; hasBn?: boolean; image?: string | null }[];
  categories: { id: string; label: string; count?: number }[];
  /** products per scent family and note id (backend from 2026-12-20; missing on an older backend) */
  families?: Record<string, number>;
  notes?: Record<string, number>;
};

async function getData(): Promise<SitemapData | null> {
  try {
    const res = await apiFetch(`${API}/discover/sitemap`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const body = await res.json();
    return Array.isArray(body?.data?.products) ? (body.data as SitemapData) : null;
  } catch {
    return null;
  }
}

type Entry = MetadataRoute.Sitemap[number];

const en = (path: string) => `${BASE_URL}${path === "/" ? "" : path}`;
const bn = (path: string) => `${BASE_URL}/bn${path === "/" ? "" : path}`;

/** A page in both languages: two entries, each naming both addresses. */
function bilingual(path: string, extra: Omit<Entry, "url"> = {}): Entry[] {
  const alternates = { languages: { en: en(path), bn: bn(path), "x-default": en(path) } };
  return [
    { ...extra, url: en(path), alternates },
    { ...extra, url: bn(path), alternates },
  ];
}

const date = (iso?: string | null): Date | undefined => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d : undefined;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [data, blogs, guideOpen] = await Promise.all([getData(), fetchBlogSlugs(), scentGuideOpen()]);
  const products = data?.products ?? [];
  // the newest product change stands for the listing pages, which change when a product does
  const newest = products.map((p) => date(p.updatedAt)).filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0];

  // ---- collection pages (empty ones stay out until they are stocked)
  const liveCategories = data ? new Set(data.categories.filter((c) => (c.count ?? 1) > 0).map((c) => c.id)) : null;
  const collectionPages = Object.values(collections)
    .filter((c) => {
      const categories: readonly string[] = "locked" in c && c.locked && "category" in c.locked ? c.locked.category ?? [] : [];
      return !categories.length || !liveCategories || categories.some((id) => liveCategories.has(id));
    })
    .flatMap((c) => bilingual(c.basePath, { lastModified: newest, changeFrequency: "daily", priority: c.basePath === "/shop" ? 0.9 : 0.8 }));

  // ---- scent family and note landing pages, only those with enough products to be indexed
  const enough = (counts: Record<string, number> | undefined, id: string) => !counts || (counts[id] ?? 0) >= MIN_PRODUCTS_TO_INDEX;
  const scentPages = [
    ...Object.keys(FAMILY_PAGES).filter((id) => enough(data?.families, id)).map((id) => `/scents/${id}`),
    ...Object.keys(NOTE_PAGES).filter((id) => enough(data?.notes, id)).map((id) => `/notes/${id}`),
  ].flatMap((path) => bilingual(path, { lastModified: newest, changeFrequency: "weekly", priority: 0.7 }));

  // ---- products: Bangla address only for products with their own Bangla text
  const productPages = products.flatMap((p): Entry[] => {
    const path = `/product/${p.slug}`;
    const extra: Omit<Entry, "url"> = {
      lastModified: date(p.updatedAt),
      changeFrequency: "weekly",
      priority: 0.8,
      ...(p.image ? { images: [p.image] } : {}),
    };
    return p.hasBn ? bilingual(path, extra) : [{ ...extra, url: en(path) }];
  });

  // ---- blog: a post with a Bangla version gets both addresses, an English-only post one
  const blogPages = blogs.flatMap((b): Entry[] => {
    const path = `/blog/${b.slug}`;
    const extra: Omit<Entry, "url"> = { lastModified: date(b.updatedAt), changeFrequency: "monthly", priority: 0.6 };
    return b.hasBn ? bilingual(path, extra) : [{ ...extra, url: en(path) }];
  });
  const blogUpdated = blogs.map((b) => date(b.updatedAt)).filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0];
  const blogList: Entry[] = !blogs.length
    ? []
    : blogs.some((b) => b.hasBn)
      ? bilingual("/blog", { lastModified: blogUpdated, changeFrequency: "weekly", priority: 0.7 })
      : [{ url: en("/blog"), lastModified: blogUpdated, changeFrequency: "weekly", priority: 0.7 }];

  // ---- other pages. Home, contact, order tracking and the AI guide are translated; the policy pages
  // are translated too (all five have Bangla text since 2026-12); about and stores are English only.
  const policies = ["/shipping-policy", "/refund-policy", "/exchange-policy", "/privacy-policy", "/terms-conditions"];
  const staticPages: Entry[] = [
    ...policies.flatMap((path) => bilingual(path, { changeFrequency: "yearly", priority: 0.3 })),
    ...bilingual("/", { lastModified: newest, changeFrequency: "daily", priority: 1 }),
    ...(guideOpen ? bilingual("/ai", { changeFrequency: "monthly", priority: 0.7 }) : []),
    ...bilingual("/contact", { changeFrequency: "yearly", priority: 0.4 }),
    ...bilingual("/track-order", { changeFrequency: "yearly", priority: 0.3 }),
    { url: en("/about"), changeFrequency: "yearly", priority: 0.5 },
    { url: en("/stores"), changeFrequency: "yearly", priority: 0.5 },
  ];

  return [...staticPages, ...collectionPages, ...scentPages, ...productPages, ...blogList, ...blogPages];
}
