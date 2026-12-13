import { Skeleton } from "@/components/ui/skeleton"
import { ProductCardSkeleton } from "@/components/Modules/Shop/ShopListingSkeleton"

// The placeholder shown for a moment while the home page loads. It follows the real page section
// by section (see page.tsx), with the same widths, grids and heights, so nothing jumps when the
// content arrives. When a section of the home page changes, change its twin here.
//
//   banner → first product row → categories →
//   the other product rows → brand story → "Why choose us" cards → customer reviews

// The page width every home section uses (same string as in the sections themselves).
const WIDTH = "mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8"

export default function HomeLoading() {
  return (
    <div className="w-full mx-auto" aria-busy="true" aria-label="Loading the home page">
      {/* Banner: nearly square on phones, wide and short on computers (see heroBoxShape) */}
      <section className="w-full overflow-hidden relative mt-1 sm:mt-2 mb-2 sm:mb-4">
        <div className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] md:px-4 lg:px-6 2xl:px-8">
          <Skeleton className="w-full aspect-[0.9] md:aspect-[2.82] rounded-none md:rounded-2xl" />
        </div>
      </section>

      <ProductRowSkeleton />

      {/* Shop by Categories: six pictures edge to edge, three per row on phones */}
      <section className={`${WIDTH} mb-8 sm:mb-10 lg:mb-12`}>
        <TitleSkeleton />
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl sm:h-48 lg:h-56" />
          ))}
        </div>
      </section>

      {[...Array(4)].map((_, i) => (
        <ProductRowSkeleton key={i} />
      ))}

      {/* Brand story: the dark green box */}
      <section className={`${WIDTH} mb-8 sm:mb-10`}>
        <div className="h-[325px] overflow-hidden rounded-2xl bg-emerald-950 px-5 py-7 sm:h-[232px] sm:px-10 sm:py-9">
          <div className="h-7 w-full max-w-lg rounded-md bg-white/15" />
          <div className="mt-2 h-7 w-3/4 max-w-md rounded-md bg-white/15" />
          <div className="mt-4 h-4 w-full max-w-xl rounded-md bg-white/10" />
          <div className="mt-2 h-4 w-full max-w-xl rounded-md bg-white/10" />
          <div className="mt-5 h-11 w-28 rounded-lg bg-white/20" />
        </div>
      </section>

      {/* Why Choose Khushbuwaala: four small cards, two per row on phones */}
      <section className={WIDTH}>
        <TitleSkeleton className="mt-6 sm:mt-8 lg:mt-10 mb-2 sm:mb-4" />
        <div className="grid w-full grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-[98px] rounded-2xl border border-gray-200 bg-white p-3 sm:p-4">
              <Skeleton className="h-4 w-3/4 rounded-md" />
              <Skeleton className="mt-2 h-3 w-full rounded-md" />
              <Skeleton className="mt-1.5 h-3 w-2/3 rounded-md" />
            </div>
          ))}
        </div>
      </section>

      {/* What our customers say: review cards, a little over one on a phone, three on a computer */}
      <section className={`${WIDTH} mt-8 sm:mt-10 lg:mt-12 mb-8 sm:mb-10`}>
        <TitleSkeleton className="mb-1 sm:mb-2" />
        <div className="overflow-hidden">
          <div className="-ml-3 flex">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="min-w-0 shrink-0 grow-0 basis-[88%] pl-3 sm:basis-1/2 lg:basis-1/3">
                <div className="h-[294px] rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
                  <Skeleton className="h-4 w-24 rounded-md" />
                  <Skeleton className="mt-4 h-4 w-full rounded-md" />
                  <Skeleton className="mt-2 h-4 w-full rounded-md" />
                  <Skeleton className="mt-2 h-4 w-2/3 rounded-md" />
                  <div className="mt-[72px] flex items-center gap-3 border-t border-stone-100 pt-4">
                    <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-28 rounded-md" />
                      <Skeleton className="mt-1.5 h-3 w-40 rounded-md" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 flex justify-center gap-1.5">
          <Skeleton className="h-2 w-6 rounded-full" />
          <Skeleton className="h-2 w-2 rounded-full" />
          <Skeleton className="h-2 w-2 rounded-full" />
        </div>
      </section>
    </div>
  )
}

// A section heading: one line of text, with the "see all" link of a product row at its right (see SectionTitle).
function TitleSkeleton({ className = "", link = false }: { className?: string; link?: boolean }) {
  return (
    <div className={`flex items-end justify-between pb-3 sm:pb-4 ${className}`}>
      <Skeleton className="h-[25px] w-44 rounded-md sm:h-[30px] sm:w-56 md:h-[35px]" />
      {link && <Skeleton className="h-5 w-20 rounded-md" />}
    </div>
  )
}

// One row of products: heading, the sliding row of cards (a little over two fit on a phone,
// six on a wide screen). See ProductCarouselClient and
// HomeProductRow.
function ProductRowSkeleton() {
  return (
    <section className={`${WIDTH} mb-8 sm:mb-10 lg:mb-12`}>
      <TitleSkeleton link />
      <div className="overflow-hidden">
        <div className="-ml-2 flex items-start md:-ml-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="min-w-0 shrink-0 grow-0 basis-1/2 pl-2 min-[360px]:basis-[46%] sm:basis-1/3 md:basis-1/4 md:pl-3 lg:basis-1/5 2xl:basis-1/6"
            >
              <ProductCardSkeleton />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
