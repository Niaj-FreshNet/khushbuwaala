import Image from "next/image"
import Link from "@/i18n/client"
import type { Locale } from "@/i18n/config"
import { getDict, fill } from "@/i18n/server"

interface CategoryCardProps {
  CategoryName: string
  CategoryImage: string
  CategoryLink: string
  locale?: Locale
}

/** A picture with the name on it; the whole tile is the link. */
export function CategoryCard({ CategoryName, CategoryImage, CategoryLink, locale = "en" }: CategoryCardProps) {
  const t = getDict(locale).home
  return (
    <Link
      href={CategoryLink}
      aria-label={fill(t.exploreCategory, { name: CategoryName })}
      className="group relative block h-32 w-full overflow-hidden rounded-2xl bg-gray-100 sm:h-48 lg:h-56"
    >
      <Image
        src={CategoryImage || "/placeholder.png"}
        alt={CategoryName} // the link has its own label; this names the picture for image search
        fill
        sizes="(max-width: 640px) 33vw, 17vw"
        className="object-cover transition-transform duration-500 ease-out motion-reduce:transition-none sm:group-hover:scale-105"
      />
      <span aria-hidden className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent" />
      <h3 className="absolute inset-x-0 bottom-0 p-2.5 text-[13px] font-semibold leading-tight text-white sm:p-3 sm:text-base">{CategoryName}</h3>
    </Link>
  )
}
