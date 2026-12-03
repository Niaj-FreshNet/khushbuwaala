"use client"

// EN / বাংলা switch. Opens the same page in the other language and remembers the choice for a year
// (cookie kw_lang, read by the proxy). The two languages are separate page trees, so the browser
// loads the new page fully (cart and wishlist are kept on the device as before).
import { LOCALE_COOKIE, localizePath, type Locale } from "@/i18n/config"
import { useLocale, usePlainPathname } from "@/i18n/client"
import { cn } from "@/lib/utils"

export function switchLanguage(to: Locale, pathname: string) {
  document.cookie = `${LOCALE_COOKIE}=${to}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
  const target = localizePath(pathname || "/", to) + window.location.search + window.location.hash
  window.location.assign(target)
}

/** Small pill for the header: shows the language you can switch TO. */
export function LanguageSwitch({ className, variant = "pill" }: { className?: string; variant?: "pill" | "row" }) {
  const locale = useLocale()
  const pathname = usePlainPathname()
  const to: Locale = locale === "bn" ? "en" : "bn"

  if (variant === "row") {
    return (
      <div className={cn("flex items-center gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1", className)} role="group" aria-label="Language / ভাষা">
        {(["en", "bn"] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => l !== locale && switchLanguage(l, pathname)}
            aria-pressed={l === locale}
            lang={l}
            className={cn(
              "flex-1 h-9 rounded-lg text-sm font-semibold transition-colors",
              l === locale ? "bg-white text-emerald-800 shadow-xs ring-1 ring-emerald-200" : "text-gray-600 hover:text-emerald-700",
            )}
          >
            {l === "en" ? "English" : "বাংলা"}
          </button>
        ))}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => switchLanguage(to, pathname)}
      lang={to}
      aria-label={to === "bn" ? "বাংলায় দেখুন (Switch to Bangla)" : "Switch to English (ইংরেজিতে দেখুন)"}
      title={to === "bn" ? "বাংলায় দেখুন" : "Switch to English"}
      className={cn(
        "inline-flex h-8 min-w-10 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 text-[13px] font-bold leading-none text-emerald-800 transition-colors hover:bg-emerald-100",
        className,
      )}
    >
      {to === "bn" ? "বাংলা" : "EN"}
    </button>
  )
}
