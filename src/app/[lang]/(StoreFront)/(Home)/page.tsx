import type { Metadata } from "next"
import { CarouselSlider } from "@/components/Modules/Home/CaoruselSlider"
import { CategoryBanner } from "@/components/Modules/Home/CategoryBanner"
import { ServicesSection } from "@/components/Modules/Home/ServiceSection"
import { HomeProductRow } from "@/components/Modules/Home/HomeProductRow"
import { HomeDiscovery } from "@/components/Modules/Home/HomeDiscovery"
import { BrandStory } from "@/components/Modules/Home/BrandStory"
import { HomeReviews } from "@/components/Modules/Home/HomeReviews"
import { HomeGuide } from "@/components/Modules/Khushbuwaali/GuideDoors"
import { scentGuideOpen } from "@/lib/blog"
import { getStorefrontSettings } from "@/lib/storefrontSettings"
import { absoluteUrl, languageAlternates, ogLocale, pageLang } from "@/i18n/server"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, t } = await pageLang(params)
  return {
    title: { absolute: t.home.metaTitle },
    description: t.home.metaDescription,
    alternates: languageAlternates("/", locale),
    openGraph: {
      title: t.home.metaTitle,
      description: t.home.ogDescription,
      url: absoluteUrl("/", locale),
      ...ogLocale(locale),
      images: [{ url: "/hero1desktop11.webp", alt: t.home.ogAlt }],
    },
  }
}

// Product rows are fetched on the server and refreshed every minute (see lib/discovery), so the
// page is ready-made HTML: nothing waits for JavaScript before products appear.
export default async function HomePage({ params }: Props) {
  const { locale, t } = await pageLang(params)
  // banners and product rows are edited in the admin panel (Storefront → Home page content).
  // Bangla pages show the built-in texts in Bangla; text the owner wrote stays as written.
  const tr = (text: string) => (locale === "bn" ? t.home.known[text] ?? text : text)
  const [settings, guideOpen] = await Promise.all([getStorefrontSettings(), scentGuideOpen()])
  const hero = settings.hero.map((slide) => ({ ...slide, alt: tr(slide.alt), buttonText: slide.buttonText && tr(slide.buttonText) }))
  const rows = settings.homeRows
    .filter((row) => row.enabled)
    .map((row) => ({ ...row, title: tr(row.title), linkLabel: row.linkLabel ? tr(row.linkLabel) : t.home.seeAll, locale }))
  const [firstRow, ...otherRows] = rows

  return (
    <div className="w-full mx-auto">
      <h1 className="sr-only">{t.home.h1}</h1>

      <CarouselSlider slides={hero} />

      {/* No loading placeholders here on purpose: the page is built ahead of time and refreshed
          every minute, so a placeholder would only add markup that no visitor ever sees. */}
      {firstRow && <HomeProductRow {...firstRow} />}

      <HomeGuide open={guideOpen} />

      <HomeDiscovery locale={locale} />

      <CategoryBanner locale={locale} />

      {otherRows.map((row) => (
        <HomeProductRow key={row.title} {...row} />
      ))}

      <BrandStory locale={locale} />

      <ServicesSection />

      {/* Chosen in the admin (Reviews page); left out when there is nothing to show */}
      <HomeReviews locale={locale} />
    </div>
  )
}
