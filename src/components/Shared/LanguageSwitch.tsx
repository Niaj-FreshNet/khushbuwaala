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
 * Header and side menu: a small outlined label with the language you can switch TO. The button around it is see-through
 * and keeps a finger-sized tap area (phones force buttons to 44px tall, so the label must not be the button).
 */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale()
  const pathname = usePlainPathname()
  const to: Locale = locale === "bn" ? "en" : "bn"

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
      {/* its own tiny font (globals.css): the full Bengali font is not downloaded for this one word */}
      <span className="font-[Inter,Kw_Bangla_Label,sans-serif] inline-flex h-5.5 items-center rounded-md border border-gray-300 px-1.5 text-[11px] font-semibold leading-none text-gray-700 transition-colors group-hover:border-emerald-600 group-hover:text-emerald-700 lg:h-6 lg:px-2 lg:text-xs">
        {to === "bn" ? "বাংলা" : "EN"}
      </span>
    </button>
  )
}
