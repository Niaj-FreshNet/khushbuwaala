import Link from "@/i18n/client"
import type { Locale } from "@/i18n/config"
import { getDict } from "@/i18n/server"

// Who is behind the shop, in the wording agreed with the owner: Khushbuwaala since 2020,
// 8+ years of working with fragrance. No counts, awards or badges.
export function BrandStory({ locale = "en" }: { locale?: Locale }) {
  const t = getDict(locale).home
  return (
    <section aria-labelledby="story-heading" className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8 mb-8 sm:mb-10">
      <div className="rounded-2xl bg-emerald-950 px-5 py-7 text-emerald-50 sm:px-10 sm:py-9">
        <h2 id="story-heading" className="max-w-3xl text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl md:text-[28px]">
          {t.storyTitle}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-100/90 sm:text-[15px]">
          {t.storyText}
        </p>
        <Link href="/about" className="mt-5 inline-flex h-11 items-center rounded-lg bg-white px-5 text-sm font-semibold text-emerald-950">
          {t.ourStory}
        </Link>
      </div>
    </section>
  )
}
