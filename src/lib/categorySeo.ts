// The owner's search-engine text for a category page (admin → Categories → SEO), with the page's
// own wording (config/collections.ts) used for anything left empty. Read on the server, cached 5 minutes.
import { apiFetch } from "@/lib/apiFetch";
import type { Locale } from "@/i18n/config";
import type { SeoFaq } from "@/lib/productSeo";

const API = process.env.NEXT_PUBLIC_API_URL;

type CategorySeo = {
  title?: string | null;
  description?: string | null;
  intro?: string | null;
  about?: string | null;
  titleBn?: string | null;
  descriptionBn?: string | null;
  introBn?: string | null;
  aboutBn?: string | null;
  faqs?: SeoFaq[] | null;
  faqsBn?: SeoFaq[] | null;
};

type CategoryRow = { categoryName?: string; seo?: CategorySeo | null };

/** "OUD ATTAR" → "oud-attar" (the id the collection pages use). */
const idOf = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function categories(): Promise<CategoryRow[]> {
  try {
    const res = await apiFetch(`${API}/category/get-categories?limit=100`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const body = await res.json();
    const rows = body?.data?.data ?? body?.data;
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

export type CategoryPageText = {
  title?: string;
  description?: string;
  intro?: string;
  about?: string;
  faqs: SeoFaq[];
};

const text = (v: string | null | undefined) => v?.trim() || undefined;

/** What the owner wrote for the first of these categories that has SEO text, in the page's language. */
export async function categoryPageText(categoryIds: readonly string[] | undefined, locale: Locale): Promise<CategoryPageText | null> {
  if (!categoryIds?.length) return null;
  const rows = await categories();
  for (const id of categoryIds) {
    const seo = rows.find((r) => r.categoryName && idOf(r.categoryName) === id)?.seo;
    if (!seo) continue;
    const bn = locale === "bn";
    const faqs = ((bn ? seo.faqsBn : seo.faqs) ?? [])
      .map((f) => ({ question: String(f?.question ?? "").trim(), answer: String(f?.answer ?? "").trim() }))
      .filter((f) => f.question && f.answer);
    return {
      title: text(bn ? seo.titleBn : seo.title),
      description: text(bn ? seo.descriptionBn : seo.description),
      intro: text(bn ? seo.introBn : seo.intro),
      about: text(bn ? seo.aboutBn : seo.about),
      faqs,
    };
  }
  return null;
}
