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

/**
 * Header: a small outlined label with the language you can switch TO. The button around it is see-through
 * and keeps a finger-sized tap area (phones force buttons to 44px tall, so the label must not be the button).
 */
export function LanguageSwitch({ className, variant = "label" }: { className?: string; variant?: "label" | "row" }) {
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
        "group inline-flex h-9 min-w-10 shrink-0 items-center justify-center rounded-lg px-0.5",
        className,
      )}
    >
      <span className="inline-flex h-5.5 items-center rounded-md border border-gray-300 px-1.5 text-[11px] font-semibold leading-none text-gray-700 transition-colors group-hover:border-emerald-600 group-hover:text-emerald-700 lg:h-6 lg:px-2 lg:text-xs">
        {to === "bn" ? "বাংলা" : "EN"}
      </span>
    </button>
  )
}
