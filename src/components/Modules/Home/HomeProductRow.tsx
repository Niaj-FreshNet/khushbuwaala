import Link from "@/i18n/client"
import { fetchDiscovery, parseShopState, slimItem } from "@/lib/discovery"
import { ProductCarouselClient } from "./ProductCarouselClient"
import type { Locale } from "@/i18n/config"

// One row of products on the home page, fetched on the server so the products (and their links)
// are in the page's HTML: visible at once on slow phones and readable by search engines.
// `query` is the same as a shop address, e.g. "category=oriental-attar" or "sort=newest".
export async function HomeProductRow({
  title,
  query,
  href,
  linkLabel = "See all",
  limit = 10,
  locale = "en",
}: {
  title: string
  query: string
  href: string
  linkLabel?: string
  limit?: number
  locale?: Locale
}) {
  const params = Object.fromEntries(new URLSearchParams(query))
  // saved rows ask for "inStock=1", which would hide pre-order products: they belong here too, last
  const result = await fetchDiscovery({ ...parseShopState(params), inStock: false }, limit)
  const items = result?.data ?? []
  // a row with nothing to show is left out
  const products = [...items.filter((p) => !p.isPreOrder), ...items.filter((p) => p.isPreOrder)].map((p) => slimItem(p, locale === "bn"))
  if (products.length < 2) return null

  return (
    <div>
      <ProductCarouselClient products={products} title={title} titleVariant="premium" />
      <div className="-mt-5 mb-8 text-center sm:-mt-6 sm:mb-10">
        <Link
          href={href}
          className="inline-flex h-10 items-center rounded-full border border-stone-300 px-5 text-sm font-semibold text-stone-800 hover:border-emerald-600 hover:text-emerald-900"
        >
          {linkLabel}
        </Link>
      </div>
    </div>
  )
}
