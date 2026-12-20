import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/Functions/ServerFn";
import ProductDetailPage from "./_components/ProductDetailPage";
import { siteConfig } from "@/config/site";
import { htmlToText } from "@/lib/text";
import { describe, fitTitle } from "@/lib/seoText";
import { brandFor, inspiredByName, isInspired } from "@/lib/inspired";
import { ldJson, ORG_ID } from "@/lib/structuredData";
import type { IProductResponse } from "@/types/product.types";
import { getPrebuildSlugs } from "@/lib/productPrebuild";
import { asLocale, type Locale } from "@/i18n/config";
import { getDict, languageAlternates, ogLocale, absoluteUrl } from "@/i18n/server";
import { hasBanglaText, localizeProduct } from "@/i18n/product";
import { fill } from "@/i18n/format";
import { getStorefrontSettings } from "@/lib/storefrontSettings";

interface Props {
  params: Promise<{ slug: string; lang: string }>;
}

// Fields the admin can fill in for search engines; older products do not have them.
type SeoFields = { metaTitle?: string | null; metaDescription?: string | null };

const titleCase = (text: string) => text.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());

/** Title and description for search results. The admin's own text wins, except that an inspired
 *  oil's title must say "inspired" (an old generator wrote titles naming only the original brand). */
function productSeoText(product: IProductResponse, locale: Locale): { title: string; description: string } {
  const t = getDict(locale);
  const seo = product as IProductResponse & SeoFields;
  const inspired = isInspired(product);
  const ownTitle = seo.metaTitle?.trim();
  const ownDescription = seo.metaDescription?.trim();
  if (inspired) {
    const name = product.name.trim();
    return {
      title: ownTitle && /inspired|ইন্সপায়ার্ড|অনুপ্রেরণা/i.test(ownTitle)
        ? ownTitle
        : fitTitle([fill(t.product.inspiredMetaTitle, { name }), fill(t.product.inspiredMetaTitleShort, { name })]),
      description: ownDescription && /inspired|অনুপ্রেরণা|ইন্সপায়ার্ড/i.test(ownDescription)
        ? ownDescription
        : fill(t.product.inspiredMetaDescription, { name }),
    };
  }
  const categoryId = (product.category?.categoryName ?? "").toLowerCase().trim().replace(/\s+/g, "-");
  const category = t.categoryNames[categoryId] || (product.category?.categoryName ? titleCase(product.category.categoryName) : t.product.perfume);
  return {
    title: ownTitle || fitTitle([fill(t.product.metaTitle, { name: product.name, category }), `${product.name} – ${category}`, product.name]),
    description: ownDescription || describe(product.description, fill(t.product.metaDescription, { name: product.name }), locale),
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lang } = await params;
  const locale = asLocale(lang);
  const t = getDict(locale);
  const found = await getProductBySlug(slug);

  if (!found) {
    return {
      title: t.product.notFoundTitle,
      description: t.product.notFoundText,
      robots: { index: false, follow: true },
    };
  }

  const product = localizeProduct(found, locale);
  const seo = product as IProductResponse & SeoFields;
  const { title, description } = productSeoText(product, locale);
  // An untranslated product's Bangla address shows the English description: it is not offered to
  // search engines as a Bangla page; its canonical is the English page and no language pair is claimed.
  const translated = hasBanglaText(found);
  const url = absoluteUrl(`/product/${slug}`, translated ? locale : "en");
  const image = product.primaryImage;

  return {
    // absolute: the site name is added once here, not again by the layout template
    title: { absolute: `${title} | ${locale === "bn" ? "খুশবুওয়ালা" : siteConfig.name}` },
    description,
    alternates: languageAlternates(`/product/${slug}`, locale, translated),
    openGraph: {
      type: "website",
      title,
      description,
      url,
      siteName: siteConfig.name,
      ...ogLocale(translated ? locale : "en"),
      images: image ? [{ url: image, alt: seo.metaTitle?.trim() || title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
    robots: { index: true, follow: true },
  };
}

/** The day a pre-order made today ships at the latest (Dhaka day, the same one the Google feed sends). */
function preOrderShipDate(leadDays: number): string {
  const dhaka = new Date(Date.now() + 6 * 3_600_000 + leadDays * 86_400_000);
  return `${dhaka.toISOString().slice(0, 10)}T00:00:00+06:00`;
}

const reviewerName = (r: { title?: string | null; user?: { name?: string | null } | null }): string | null => {
  for (const candidate of [r.title, r.user?.name]) {
    const name = candidate?.trim();
    // a review signed with the shop's own name is not a customer's: it is left out of the review list
    if (name && /khushbu\s*waala/i.test(name)) return null;
    if (name && name.toLowerCase() !== "anonymous") return name;
  }
  return null;
};

/** schema.org Product data for Google (rich results, Shopping). Only facts the page shows.
 *  `url` is the page's canonical address (English when the product has no Bangla text). */
function productStructuredData(product: IProductResponse, url: string, locale: Locale, leadDays: number) {
  const prices = (product.variants ?? []).map((v) => Number(v.price)).filter((p) => Number.isFinite(p) && p > 0);
  const inspired = isInspired(product);
  const brand = brandFor(product);
  // a rating only from published reviews (the backend sends only those; checked again here)
  const reviews = (product.reviews ?? []).filter((r) => r.isPublished !== false && Number(r.rating) >= 1 && Number(r.rating) <= 5);
  const average = reviews.length ? reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length : 0;
  const t = getDict(locale);
  const text = htmlToText(product.description);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: inspired ? inspiredByName(product.name) : product.name,
    inLanguage: locale === "bn" ? "bn" : "en",
    description: (inspired ? `${fill(t.product.inspiredLine, { name: product.name })} ${text}` : text).slice(0, 5000),
    image: [product.primaryImage, ...(product.otherImages ?? [])].filter(Boolean),
    sku: product.id,
    url,
    ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
    ...(product.category?.categoryName ? { category: titleCase(product.category.categoryName) } : {}),
    ...(prices.length
      ? {
          offers: {
            "@type": "AggregateOffer",
            url,
            priceCurrency: "BDT",
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: prices.length,
            // never "OutOfStock": the shop sells every listed product, at worst as a pre-order.
            // Must say the same as the Google feed (backend: feedAvailability).
            ...(product.isPreOrder
              ? { availability: "https://schema.org/PreOrder", availabilityStarts: preOrderShipDate(leadDays) }
              : { availability: "https://schema.org/InStock" }),
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@id": ORG_ID },
          },
        }
      : {}),
    ...(reviews.length
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: average.toFixed(1), reviewCount: reviews.length, bestRating: 5, worstRating: 1 },
          // the newest reviews with a named author, as listed on the page (the name a guest typed is
          // stored as the review's title, as the review list shows it)
          review: reviews
            .map((r) => ({ r, author: reviewerName(r) }))
            .filter((x): x is { r: (typeof reviews)[number]; author: string } => !!x.author)
            .slice(0, 5)
            .map(({ r, author }) => ({
              "@type": "Review",
              author: { "@type": "Person", name: author },
              datePublished: new Date(r.createdAt).toISOString().slice(0, 10),
              reviewRating: { "@type": "Rating", ratingValue: Number(r.rating), bestRating: 5, worstRating: 1 },
              ...(r.comment?.trim() ? { reviewBody: r.comment.trim() } : {}),
            })),
        }
      : {}),
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug, lang } = await params;
  const locale = asLocale(lang);
  const found = await getProductBySlug(slug);

  if (!found) return notFound();
  const product = localizeProduct(found, locale);
  const { preOrder } = await getStorefrontSettings();
  const url = absoluteUrl(`/product/${slug}`, hasBanglaText(found) ? locale : "en");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson(productStructuredData(product, url, locale, preOrder.leadDays)),
        }}
      />
      <ProductDetailPage product={product} locale={locale} />
    </>
  );
}

// A price or stock change in the admin shows here within 5 minutes (it used to take up to an hour).
export const revalidate = 300;

// Product pages are built ahead of time in both languages, so a visitor arriving from an ad gets a
// ready page. Products added later are built on their first visit (then kept like the others).
// English and Bangla must get the same list: if one language has no slug, Next builds neither.
export async function generateStaticParams() {
  return (await getPrebuildSlugs()).map((slug) => ({ slug }));
}
