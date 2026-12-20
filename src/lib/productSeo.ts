// Search-engine fields the owner fills in per product in the admin (product editor, "SEO").
// Older products have none of them: every reader here falls back to what the page already shows.
import type { Locale } from "@/i18n/config";

export type SeoFaq = { question: string; answer: string };

/** Stored on the product as `seo` (backend from 2026-12-20). */
export type ProductSeoFields = {
  seo?: {
    imageAlt?: string | null;
    imageAltBn?: string | null;
    faqs?: SeoFaq[] | null;
    faqsBn?: SeoFaq[] | null;
  } | null;
};

const clean = (list: SeoFaq[] | null | undefined): SeoFaq[] =>
  (list ?? [])
    .map((f) => ({ question: String(f?.question ?? "").trim(), answer: String(f?.answer ?? "").trim() }))
    .filter((f) => f.question && f.answer);

/** The product's questions and answers in the page's language (Bangla page: Bangla ones, else none). */
export function productFaqs(product: object, locale: Locale): SeoFaq[] {
  const seo = (product as ProductSeoFields).seo;
  return clean(locale === "bn" ? seo?.faqsBn : seo?.faqs);
}

/** The owner's description of the main photo, in the page's language (null when not written). */
export function productImageAlt(product: object, locale: Locale): string | null {
  const seo = (product as ProductSeoFields).seo;
  const alt = (locale === "bn" ? seo?.imageAltBn : null) || seo?.imageAlt;
  return alt?.trim() || null;
}
