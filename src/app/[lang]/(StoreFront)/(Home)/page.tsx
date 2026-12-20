import type { Metadata } from "next"
import { CarouselSlider } from "@/components/Modules/Home/CaoruselSlider"
import { CategoryBanner } from "@/components/Modules/Home/CategoryBanner"
import { ServicesSection } from "@/components/Modules/Home/ServiceSection"
import { HomeProductRow } from "@/components/Modules/Home/HomeProductRow"
import { BrandStory } from "@/components/Modules/Home/BrandStory"
import { HomeReviews } from "@/components/Modules/Home/HomeReviews"
import { getStorefrontSettings } from "@/lib/storefrontSettings"
import { absoluteUrl, languageAlternates, ogLocale, pageLang } from "@/i18n/server"
import { ldJson, storeLd } from "@/lib/structuredData"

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
      type: "website",
      ...ogLocale(locale),
      images: [{ url: "/banners/share.jpg", width: 1200, height: 630, alt: t.home.ogAlt }],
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
  const settings = await getStorefrontSettings()
  const bn = locale === "bn"
  const hero = settings.hero.map((slide) => ({
    ...slide,
    alt: (bn && slide.titleBn) || tr(slide.alt),
    title: (bn && slide.titleBn) || slide.title,
    text: (bn && slide.textBn) || slide.text,
    buttonText: (bn && slide.buttonTextBn) || (slide.buttonText && tr(slide.buttonText)),
  }))
  const rows = settings.homeRows
    .filter((row) => row.enabled)
    .map((row) => ({ ...row, title: tr(row.title), linkLabel: row.linkLabel ? tr(row.linkLabel) : t.home.seeAll, locale }))
  const [firstRow, ...otherRows] = rows

  return (
    <div className="w-full mx-auto">
      {/* the Dhaka showroom for search engines (Google Maps and local results) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(storeLd()) }} />

      <CarouselSlider slides={hero} />

      {/* The page's one main heading: visible (it used to be hidden), small and plain under the banners */}
      <h1 className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8 pt-3 sm:pt-4 text-sm sm:text-base font-semibold text-gray-700">
        {t.home.h1}
      </h1>

      {/* No loading placeholders here on purpose: the page is built ahead of time and refreshed
          every minute, so a placeholder would only add markup that no visitor ever sees. */}
      {firstRow && <HomeProductRow {...firstRow} />}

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
