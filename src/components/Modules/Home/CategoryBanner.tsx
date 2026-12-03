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
      description: "Traditional attars such as ruh khus: earthy, calm and close to the skin.",
    },
    {
      CategoryName: "Orientals",
      CategoryImage: "/images/oriental-category.jpg",
      CategoryLink: "/oriental-attar",
      description: "Authentic oriental and Arabian attar, rich in tradition and exotic aromas.",
    },
    {
      CategoryName: "Oud Collection",
      CategoryImage: "/images/oud-category.jpg",
      CategoryLink: "/artificial-oud",
      description: "Blended oud oils with deep, woody, slightly smoky character.",
    },
    {
      CategoryName: "Perfume Oils",
      CategoryImage: "/images/inspired-category.jpg",
      CategoryLink: "/inspired-perfume-oil",
      description: "High-quality inspired perfume oils that capture the essence of luxury fragrances.",
    },
    {
      CategoryName: "Brand Perfumes",
      CategoryImage: "/images/brand-perfume-category.jpg",
      CategoryLink: "/brand-perfumes",
      description: "Designer Perfumes from Popular Brands.",
    },
    {
      CategoryName: "All Perfumes",
      CategoryImage: "/images/ab-category.jpg",
      CategoryLink: "/shop",
      description: "Everything in one place. Filter by the scent you like.",
    },
  ]
  // names and lines in the page's language (same order as above)
  const categories = base.map((c, i) => ({ ...c, CategoryName: t.categories[i]?.name ?? c.CategoryName, description: t.categories[i]?.description ?? c.description }))

  return (
    <section className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8 mb-8 sm:mb-10 lg:mb-12" aria-labelledby="categories-heading">
      <div className="px-0">
        <SectionTitle
          title={t.categoriesTitle}
          variant="premium"
        />
      </div>

      <div className="w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] mx-auto">        {/* ✅ Client component handles motion + rendering */}
        <CategoryGridClient categories={categories} locale={locale} />
      </div>
    </section>
  )
}
