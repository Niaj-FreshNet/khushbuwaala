// Language helpers for server components and page metadata.
import type { Metadata } from "next"
import { siteConfig } from "@/config/site"
import { asLocale, localizePath, OG_LOCALE, type Locale } from "./config"
import { en, type Messages } from "./messages/en"
import { bn } from "./messages/bn"

export const getDict = (locale: Locale): Messages => (locale === "bn" ? bn : en)

/** `params` of a page or layout under [lang] → its language and words. */
export async function pageLang(params: Promise<{ lang?: string }> | { lang?: string }): Promise<{ locale: Locale; t: Messages }> {
  const { lang } = await params
  const locale = asLocale(lang)
  return { locale, t: getDict(locale) }
}

/** Full address of a shop path in a language. */
export const absoluteUrl = (path: string, locale: Locale): string => {
  const p = localizePath(path, locale)
  return `${siteConfig.url}${p === "/" ? "" : p}`
}

/**
 * canonical + hreflang for a page that exists in both languages.
 * `translated: false` = the page's own text is English only (policies, blog): the Bangla copy then
 * points Google to the English page and lists no language versions.
 */
export const languageAlternates = (path: string, locale: Locale, translated = true): NonNullable<Metadata["alternates"]> =>
  translated
    ? {
        canonical: absoluteUrl(path, locale),
        languages: { en: absoluteUrl(path, "en"), bn: absoluteUrl(path, "bn"), "x-default": absoluteUrl(path, "en") },
      }
    : { canonical: absoluteUrl(path, "en") }

/** Open Graph language fields for a page. */
export const ogLocale = (locale: Locale) => ({
  locale: OG_LOCALE[locale],
  alternateLocale: [OG_LOCALE[locale === "bn" ? "en" : "bn"]],
})

export { fill } from "./format"
