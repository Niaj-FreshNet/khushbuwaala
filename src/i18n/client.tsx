"use client"

// Language for client components: which language the page is in, its words, and links/navigation
// that stay in that language. The [lang] layout puts the provider around every page.
import NextLink from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from "react"
import { DEFAULT_LOCALE, localizePath, stripLocale, type Locale } from "./config"
import type { Messages } from "./messages/en"
import { en } from "./messages/en"
import { bn } from "./messages/bn"

const DICTS: Record<Locale, Messages> = { en, bn }

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

/** The page's language ("en" or "bn"). */
export const useLocale = (): Locale => useContext(LocaleContext)

/** The words of the page's language: `const t = useT(); t.cart.title` */
export const useT = (): Messages => DICTS[useLocale()]

type LinkProps = ComponentProps<typeof NextLink>

const localizeHref = (href: LinkProps["href"], locale: Locale): LinkProps["href"] => {
  if (typeof href === "string") return localizePath(href, locale)
  if (href && typeof href === "object" && typeof href.pathname === "string") return { ...href, pathname: localizePath(href.pathname, locale) }
  return href
}

/** next/link that keeps the shopper in their language (/shop → /bn/shop on Bangla pages). */
export default function Link({ href, ...rest }: LinkProps) {
  const locale = useLocale()
  return <NextLink href={localizeHref(href, locale)} {...rest} />
}

/** useRouter whose push/replace/prefetch stay in the page's language. */
export function useLocaleRouter() {
  const router = useRouter()
  const locale = useLocale()
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(localizePath(href, locale), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) => router.replace(localizePath(href, locale), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) => router.prefetch(localizePath(href, locale), options),
    }),
    [router, locale],
  )
}

/** The address without the language part ("/bn/shop" → "/shop"), for "is this link active" checks. */
export function usePlainPathname(): string {
  return stripLocale(usePathname() || "/")
}
