import { SectionTitle } from "./SectionTitle"
import { CategoryGridClient } from "./CategoryGridClient"
import type { Locale } from "@/i18n/config"
import { getDict } from "@/i18n/server"

export function CategoryBanner({ locale = "en" }: { locale?: Locale }) {
  const t = getDict(locale).home
  const base = [
    {
      CategoryName: "Natural Attar",
      CategoryImage: "/images/natural-category.jpg",
      CategoryLink: "/organic-attar",
    },
    {
      CategoryName: "Orientals",
      CategoryImage: "/images/oriental-category.jpg",
      CategoryLink: "/oriental-attar",
    },
    {
      CategoryName: "Oud Collection",
      CategoryImage: "/images/oud-category.jpg",
      CategoryLink: "/artificial-oud",
    },
    {
      CategoryName: "Perfume Oils",
      CategoryImage: "/images/inspired-category.jpg",
      CategoryLink: "/inspired-perfume-oil",
    },
    {
      CategoryName: "Brand Perfumes",
      CategoryImage: "/images/brand-perfume-category.jpg",
      CategoryLink: "/brand-perfumes",
    },
    {
      CategoryName: "All Perfumes",
      CategoryImage: "/images/ab-category.jpg",
      CategoryLink: "/shop",
    },
  ]
  // names in the page's language (same order as above)
  const categories = base.map((c, i) => ({ ...c, CategoryName: t.categories[i]?.name ?? c.CategoryName }))

  return (
    <section className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8 mb-8 sm:mb-10 lg:mb-12" aria-labelledby="categories-heading">
      <SectionTitle title={t.categoriesTitle} />
      <CategoryGridClient categories={categories} locale={locale} />
    </section>
  )
}
