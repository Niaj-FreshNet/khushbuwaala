import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/Functions/ServerFn";
import ProductDetailPage from "./_components/ProductDetailPage";
import { siteConfig } from "@/config/site";
import { htmlToText, toSummary } from "@/lib/text";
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
type SeoFields = { metaTitle?: string | null; metaDescription?: string | null; reviewCount?: number; averageRating?: number };

const titleCase = (text: string) => text.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());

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
  const categoryId = (product.category?.categoryName ?? "").toLowerCase().trim().replace(/\s+/g, "-");
  const category = t.categoryNames[categoryId] || (product.category?.categoryName ? titleCase(product.category.categoryName) : t.product.perfume);
  const title = seo.metaTitle?.trim() || fill(t.product.metaTitle, { name: product.name, category });
  const description =
    seo.metaDescription?.trim() ||
    toSummary(product.description) ||
    fill(t.product.metaDescription, { name: product.name });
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
      title: product.name,
      description,
      url,
      siteName: siteConfig.name,
      ...ogLocale(translated ? locale : "en"),
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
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

/** schema.org Product data for Google (rich results, Shopping). Only facts the page shows. */
function productStructuredData(product: IProductResponse, slug: string, locale: Locale, leadDays: number) {
  const seo = product as IProductResponse & SeoFields;
  const prices = (product.variants ?? []).map((v) => Number(v.price)).filter((p) => Number.isFinite(p) && p > 0);
  const url = absoluteUrl(`/product/${slug}`, locale);
  const reviewCount = Number(seo.reviewCount) || 0;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    inLanguage: locale === "bn" ? "bn" : "en",
    description: htmlToText(product.description).slice(0, 5000),
    image: [product.primaryImage, ...(product.otherImages ?? [])].filter(Boolean),
    sku: product.id,
    url,
    ...(product.brand?.trim() ? { brand: { "@type": "Brand", name: product.brand.trim() } } : {}),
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
            seller: { "@type": "Organization", name: siteConfig.name },
          },
        }
      : {}),
    // a rating is only sent when real, published reviews exist
    ...(reviewCount > 0 && Number(seo.averageRating) > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(seo.averageRating).toFixed(1), reviewCount } }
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

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productStructuredData(product, slug, locale, preOrder.leadDays)).replace(/</g, "\\u003c"),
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
