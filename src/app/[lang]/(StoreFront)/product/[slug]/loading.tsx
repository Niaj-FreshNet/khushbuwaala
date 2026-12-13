import { Skeleton } from "@/components/ui/skeleton";

const WIDTH = "mx-auto max-w-7xl px-3 sm:px-4 lg:px-6";

// The placeholder shown for a moment while a product page loads. Same order and sizes as the page itself
// (ProductDetailPage), so nothing jumps when the content arrives.
export default function ProductPageLoading() {
  return (
    <>
      <div className={`${WIDTH} bg-white pb-3 pt-5`}>
        <Skeleton className="h-4 w-56 rounded-md" />
      </div>

      <main className="bg-white">
        <section className={`${WIDTH} grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-6 xl:gap-8`}>
          {/* Photos */}
          <div className="mx-auto w-full max-w-[520px] space-y-3 lg:max-w-none">
            <Skeleton className="aspect-square w-full rounded-2xl" />
            <div className="flex justify-center gap-2.5 py-1">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-14 rounded-lg sm:h-16 sm:w-16" />
              ))}
            </div>
          </div>

          {/* Name, price, sizes, quantity, buttons */}
          <div className="space-y-3">
            <Skeleton className="h-8 w-3/5 rounded-md sm:h-9" />
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-5 w-24 rounded-md" />
            <div className="grid grid-cols-4 gap-2 sm:gap-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-14 w-full rounded-2xl" />
            <div className="flex flex-col gap-1.5 sm:flex-row sm:gap-2">
              <Skeleton className="h-12 flex-none rounded-xl sm:h-14 sm:flex-1" />
              <Skeleton className="h-12 flex-none rounded-xl sm:h-14 sm:flex-1" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-11 flex-1 rounded-xl" />
              <Skeleton className="h-11 flex-1 rounded-xl" />
            </div>
          </div>
        </section>

        {/* Facts and details */}
        <section className={`${WIDTH} space-y-3 py-6`}>
          <Skeleton className="h-6 w-48 rounded-md" />
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-5 w-full max-w-xl rounded-md" />
          ))}
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </section>
      </main>
    </>
  );
}
