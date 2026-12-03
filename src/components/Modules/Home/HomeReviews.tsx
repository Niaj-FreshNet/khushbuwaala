import { fetchHomeReviews } from "@/lib/homeReviews"
import { SectionTitle } from "./SectionTitle"
import { HomeReviewsCarousel } from "./HomeReviewsCarousel"
import type { Locale } from "@/i18n/config"
import { getDict } from "@/i18n/server"

// "What our customers say": the shop's 5-star product reviews, in a slider. Which reviews show is
// decided in the admin (Reviews page). With nothing to show the section is simply left out, so
// the page never has an empty band or made-up praise.
export async function HomeReviews({ locale = "en" }: { locale?: Locale }) {
  const t = getDict(locale).home
  const reviews = await fetchHomeReviews()
  if (reviews.length < 3) return null

  return (
    <section
      aria-label={t.reviewsLabel}
      className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8 mt-8 sm:mt-10 lg:mt-12 mb-8 sm:mb-10"
    >
      <SectionTitle
        title={t.reviewsTitle}
        className="mb-1 sm:mb-2"
      />
      <HomeReviewsCarousel reviews={reviews} />
    </section>
  )
}
