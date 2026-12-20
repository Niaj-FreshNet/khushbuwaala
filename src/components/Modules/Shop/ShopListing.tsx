import type { Metadata } from "next";
import Link from "@/i18n/client"
import {
  countActiveFilters,
  fetchDiscovery,
  slimItem,
  parseShopState,
  shopHref,
  type FacetGroup,
  type ShopState,
} from "@/lib/discovery";
import { siteConfig } from "@/config/site";
import { ShopView } from "./ShopView";
import { localizePath, type Locale } from "@/i18n/config";
import { absoluteUrl, fill, getDict, languageAlternates, ogLocale } from "@/i18n/server";
import Breadcrumbs from "@/components/Shared/Breadcrumbs";
import { categoryPageText } from "@/lib/categorySeo";
import { faqLd, ldJson } from "@/lib/structuredData";
import type { SeoFaq } from "@/lib/productSeo";

export type ShopSearchParams = Promise<Record<string, string | string[] | undefined>>;

export type ShopListingConfig = {
  /** Address of the page, e.g. "/shop" or "/oud-attar" */
  basePath: string;
  /** Page heading (the only h1) */
  heading: string;
  /** One or two honest sentences under the heading */
  intro: string;
  /** Browser title and search-result description */
  title: string;
  description: string;
  /** Filters this page always applies (a collection page locks its category) */
  locked?: Partial<Record<FacetGroup, string[]>>;
  /** Sort used when the customer has not picked one */
  defaultSort?: string;
  /** With fewer products than this the page is shown but not offered to search engines (thin page) */
  minProductsToIndex?: number;
  /** Language of the page (default English) */
  locale?: Locale;
  /** Longer text shown under the products (the owner's, from the admin) */
  about?: string;
  /** Questions and answers shown at the end of the page (the owner's, from the admin) */
  faqs?: SeoFaq[];
  /** Closely related pages (a note page and the category of the same name), linked under the products */
  related?: { href: string; label: string }[];
};

/** The page's own wording with what the owner wrote for its category in the admin laid over it. */
async function withOwnerText(config: ShopListingConfig): Promise<ShopListingConfig> {
  const own = await categoryPageText(config.locked?.category, config.locale ?? "en");
  if (!own) return config;
  return {
    ...config,
    title: own.title ?? config.title,
    description: own.description ?? config.description,
    intro: own.intro ?? config.intro,
    about: own.about ?? config.about,
    faqs: own.faqs.length ? own.faqs : config.faqs,
  };
}

const PAGE_SIZE = 24;

const resolveState = async (config: ShopListingConfig, searchParams: ShopSearchParams): Promise<ShopState> => {
  const state = parseShopState(await searchParams);
  for (const [group, values] of Object.entries(config.locked ?? {})) {
    const key = group as FacetGroup;
    state[key] = Array.from(new Set([...(values ?? []), ...state[key]]));
  }
  if (!state.sort && config.defaultSort) state.sort = config.defaultSort;
  return state;
};

/** Title, description, canonical and index rules for a shop or collection page. */
export async function shopMetadata(pageConfig: ShopListingConfig, searchParams: ShopSearchParams): Promise<Metadata> {
  const config = await withOwnerText(pageConfig);
  const state = await resolveState(config, searchParams);
  const filtered = countActiveFilters(state, config.locked) > 0 || state.q !== "";
  const locale = config.locale ?? "en";
  const t = getDict(locale);
  const pageSuffix = state.page > 1 ? fill(t.shop.pageSuffix, { n: state.page }) : "";
  const pageQuery = state.page > 1 && !filtered ? `?page=${state.page}` : "";
  const canonical = `${absoluteUrl(config.basePath, locale)}${pageQuery}`;
  // the same page in the other language (page 2 of English = page 2 of Bangla)
  const languages = Object.fromEntries(
    Object.entries(languageAlternates(config.basePath, locale).languages ?? {}).map(([k, v]) => [k, `${v}${pageQuery}`])
  );
  // A collection with nothing in it yet is not worth a search result (same request as the page makes,
  // so it is answered from the cache).
  const result = filtered ? null : await fetchDiscovery(state, PAGE_SIZE);
  const empty = result !== null && result.meta.total < Math.max(1, config.minProductsToIndex ?? 1);
  // The same products in another order are the same page: only the default order is indexed.
  const sorted = state.sort !== "" && state.sort !== (config.defaultSort ?? "");
  // link previews (Facebook, WhatsApp): the first product's photo, else the shop's share picture
  const image = result?.data.find((p) => p.primaryImage)?.primaryImage || siteConfig.ogImage;

  return {
    title: { absolute: `${config.title}${pageSuffix} | ${t.common.siteName}` },
    description: config.description,
    alternates: { canonical, languages },
    // Filtered and searched views are for people, not for the index: they would be thousands of
    // near-identical pages. The plain collection pages (and their pages 2, 3…) are indexed.
    robots: filtered || empty || sorted ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title: `${config.title} | ${t.common.siteName}`,
      description: config.description,
      url: canonical,
      siteName: siteConfig.name,
      type: "website",
      ...ogLocale(locale),
      images: [{ url: image, alt: config.heading }],
    },
    twitter: { card: "summary_large_image", title: `${config.title} | ${t.common.siteName}`, description: config.description, images: [image] },
  };
}

export async function ShopListing({ config: pageConfig, searchParams }: { config: ShopListingConfig; searchParams: ShopSearchParams }) {
  const config = await withOwnerText(pageConfig);
  const state = await resolveState(config, searchParams);
  const result = await fetchDiscovery(state, PAGE_SIZE);
  const locale = config.locale ?? "en";
  const t = getDict(locale);
  const url = (path: string) => absoluteUrl(path, locale);
  const filtered = countActiveFilters(state, config.locked) > 0 || state.q !== "";

  // What the page looks like before the customer touches anything (sort is implied, not in links)
  const linkState = { ...state, sort: state.sort === config.defaultSort ? "" : state.sort };

  const offset = result ? (result.meta.page - 1) * result.meta.limit : 0;
  const structuredData = result && {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: config.heading,
    description: config.description,
    url: url(config.basePath),
    inLanguage: locale,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: result.meta.total,
      itemListElement: result.data.map((p, i) => ({
        "@type": "ListItem",
        position: offset + i + 1,
        url: url(`/product/${p.slug}`),
        name: p.name,
      })),
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t.common.home, item: url("/") },
        ...(config.basePath === "/shop"
          ? [{ "@type": "ListItem", position: 2, name: t.common.shop, item: url("/shop") }]
          : [
              { "@type": "ListItem", position: 2, name: t.common.shop, item: url("/shop") },
              { "@type": "ListItem", position: 3, name: config.heading, item: url(config.basePath) },
            ]),
      ],
    },
  };

  const emptyCollection = result && result.meta.total === 0 && !filtered;
  const crumbs = [
    { name: t.common.home, href: "/" },
    ...(config.basePath === "/shop" ? [] : [{ name: t.common.shop, href: "/shop" }]),
    { name: config.heading, href: config.basePath, current: true },
  ];
  const faqs = config.faqs ?? [];
  const faqData = !filtered && result?.meta.page === 1 ? faqLd(faqs) : null;

  return (
    <div className="bg-white pb-8">
      {structuredData && !filtered && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(structuredData) }} />
      )}
      {faqData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(faqData) }} />}
      {/* Plain links so search engines can walk the pages even without JavaScript */}
      {result && !filtered && result.meta.page > 1 && (
        <link rel="prev" href={localizePath(shopHref(config.basePath, { ...linkState, page: result.meta.page - 1 }, config.locked), locale)} />
      )}
      {result && !filtered && result.meta.page < result.meta.totalPage && (
        <link rel="next" href={localizePath(shopHref(config.basePath, { ...linkState, page: result.meta.page + 1 }, config.locked), locale)} />
      )}

      <header className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8 pb-3 pt-1 sm:pt-2">
        <Breadcrumbs items={crumbs} />
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">{config.heading}</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-[15px]">{config.intro}</p>
      </header>

      {emptyCollection ? (
        <div className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8">
          <div className="rounded-2xl border border-stone-200 px-6 py-12 text-center">
            <h2 className="text-lg font-semibold text-stone-900">{t.shop.emptyTitle}</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-stone-600">
              {t.shop.emptyText}
            </p>
            <Link
              href="/shop"
              className="mt-4 inline-flex h-10 items-center rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white"
            >
              {t.shop.browseAll}
            </Link>
          </div>
        </div>
      ) : (
        <ShopView
          basePath={config.basePath}
          listName={config.heading}
          state={linkState}
          locked={config.locked}
          result={result && { ...result, data: result.data.map((i) => slimItem(i, locale === "bn")) }}
        />
      )}

      {/* The owner's longer text and questions about this kind of product: first page only, never on
          a filtered view (the same words on every page would be repeated text). */}
      {!filtered && result?.meta.page === 1 && (config.about || faqs.length > 0 || (config.related?.length ?? 0) > 0) && (
        <section className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8 pt-8">
          <div className="max-w-3xl">
            {config.about && (
              <div className="text-sm sm:text-[15px] leading-relaxed text-gray-700 whitespace-pre-line">{config.about}</div>
            )}
            {config.related && config.related.length > 0 && (
              <p className="mt-4 text-sm text-gray-700">
                {t.shop.relatedLead}{" "}
                {config.related.map((r, i) => (
                  <span key={r.href}>
                    {i > 0 && ", "}
                    <Link href={r.href} className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800">
                      {r.label}
                    </Link>
                  </span>
                ))}
              </p>
            )}
            {faqs.length > 0 && (
              <>
                <h2 className="mt-6 mb-2 text-lg sm:text-xl font-bold text-gray-900">{t.shop.faqHeading}</h2>
                <dl className="rounded-2xl border border-gray-200 divide-y divide-gray-100">
                  {faqs.map((f) => (
                    <div key={f.question} className="px-4 py-3">
                      <dt className="text-sm font-semibold text-gray-900">{f.question}</dt>
                      <dd className="mt-1 text-sm text-gray-700 whitespace-pre-line">{f.answer}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
