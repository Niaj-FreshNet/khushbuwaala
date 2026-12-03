// Languages of the shop. English is the default and keeps the old addresses (/shop);
// Bangla pages live under /bn (/bn/shop). Shared by the proxy, server pages and client parts.

export const LOCALES = ["en", "bn"] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = "en"

/** Cookie that remembers the shopper's choice (set by the language switch). */
export const LOCALE_COOKIE = "kw_lang"

export const isLocale = (v: unknown): v is Locale => v === "en" || v === "bn"
export const asLocale = (v: unknown): Locale => (isLocale(v) ? v : DEFAULT_LOCALE)

/** Is this a link inside the shop that should follow the language? (not /api, files, other sites) */
const isShopPath = (path: string) =>
  path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/api/") && !path.startsWith("/_next/") && !/\.[a-z0-9]{2,5}$/i.test(path.split(/[?#]/)[0])

/** "/bn/shop?x=1" → "/shop?x=1" (also the internal "/en/..." form); plain paths are returned unchanged. */
export const stripLocale = (path: string): string => {
  for (const prefix of ["/bn", "/en"]) {
    if (path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`) || path.startsWith(`${prefix}#`)) {
      const rest = path.slice(3)
      return rest.startsWith("/") ? rest : `/${rest}`
    }
  }
  return path
}

/** The same address in the given language: "/shop" + bn → "/bn/shop"; "/bn/shop" + en → "/shop". */
export const localizePath = (path: string, locale: Locale): string => {
  if (!isShopPath(path)) return path
  const plain = stripLocale(path)
  if (locale === DEFAULT_LOCALE) return plain
  if (plain === "/") return "/bn"
  if (plain.startsWith("/?") || plain.startsWith("/#")) return `/bn${plain.slice(1)}`
  return `/bn${plain}`
}

/** html lang / Open Graph locale */
export const HTML_LANG: Record<Locale, string> = { en: "en", bn: "bn" }
export const OG_LOCALE: Record<Locale, string> = { en: "en_US", bn: "bn_BD" }
