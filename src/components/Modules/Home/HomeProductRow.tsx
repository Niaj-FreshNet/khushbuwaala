import { currentPath, fetchDiscovery, parseShopState, slimItem } from "@/lib/discovery"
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

  // a row saved with an old category address links straight to the new one (no redirect hop)
  return <ProductCarouselClient products={products} title={title} href={currentPath(href)} linkLabel={linkLabel} />
}
