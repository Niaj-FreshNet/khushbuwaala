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
};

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
export async function shopMetadata(config: ShopListingConfig, searchParams: ShopSearchParams): Promise<Metadata> {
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
    },
  };
}

export async function ShopListing({ config, searchParams }: { config: ShopListingConfig; searchParams: ShopSearchParams }) {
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

  return (
    <div className="bg-white pb-8">
      {structuredData && !filtered && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      )}
      {/* Plain links so search engines can walk the pages even without JavaScript */}
      {result && !filtered && result.meta.page > 1 && (
        <link rel="prev" href={localizePath(shopHref(config.basePath, { ...linkState, page: result.meta.page - 1 }, config.locked), locale)} />
      )}
      {result && !filtered && result.meta.page < result.meta.totalPage && (
        <link rel="next" href={localizePath(shopHref(config.basePath, { ...linkState, page: result.meta.page + 1 }, config.locked), locale)} />
      )}

      <header className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8 pb-3 pt-4 sm:pt-6">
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
    </div>
  );
}
