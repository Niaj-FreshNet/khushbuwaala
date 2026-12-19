// Which text of a product to show in each language. Bangla pages use the Bangla written in the
// admin where it exists and fall back to the English text field by field.
import type { Locale } from "./config"
import type { IProductResponse } from "@/types/product.types"

/** The product with its description (and SEO text) in the page's language; the name stays English. */
export const localizeProduct = (product: IProductResponse, locale: Locale): IProductResponse => {
  if (locale !== "bn" || !product.bn) return product
  const bn = product.bn
  return {
    ...product,
    description: bn.description?.trim() || product.description,
    metaTitle: bn.metaTitle?.trim() || product.metaTitle,
    metaDescription: bn.metaDescription?.trim() || product.metaDescription,
  }
}

/**
 * Does the product have its own Bangla text? Only then is /bn/product/... a real Bangla page that
 * search engines may pair with the English one (hreflang) and that belongs in the sitemap.
 * Without it the Bangla address shows the English description and points Google to the English page.
 */
export const hasBanglaText = (product: Pick<IProductResponse, "bn">): boolean => !!product.bn?.description?.trim()

/** Bangla spelling of the name, only on Bangla pages and only when it differs from the English. */
export const nameBnFor = (name: string, nameBn: string | null | undefined, locale: Locale): string | null => {
  const bn = nameBn?.trim()
  return locale === "bn" && bn && bn.toLowerCase() !== name.trim().toLowerCase() ? bn : null
}
