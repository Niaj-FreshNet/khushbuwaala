"use client"

import Link, { useT } from "@/i18n/client"
import { ChevronRight } from "lucide-react"
import type { Messages } from "@/i18n/messages/en"

type CollectionKey = keyof Messages["collections"]

// Grouped the way the category plan reads (KHUSHBUWAALA_CATEGORY_PLAN.md). Only collections that
// have products: /brand-attar, /designer-perfumes, /niche-perfumes and /accessories join when stocked.
const ATTARS: CollectionKey[] = ["inspired-perfume-oil", "oriental-attar", "floral-attar", "musk-attar", "oud-attar", "natural-attar"]
const PERFUMES: CollectionKey[] = ["brand-perfumes", "arabian-perfumes", "gifts-and-packages"]
// Scent family pages (/scents/<id>); ids match src/config/scentPages.ts
const SCENTS = ["fresh", "floral", "woody", "sweet", "musky", "spicy"] as const

/** The card that opens under "Categories" on computers. Text only, one link per collection. */
export function DesktopCategoryMenu() {
  const t = useT()
  const c = t.collections

  const item = (key: CollectionKey) => (
    <li key={key}>
      <Link
        href={key === "gifts-and-packages" ? "/gifts-and-packages" : `/${key}`}
        className="group/item block rounded-lg px-2.5 py-2 transition-colors duration-150 hover:bg-emerald-50 focus-visible:bg-emerald-50 focus-visible:outline-none"
      >
        <span className="block text-sm font-semibold text-gray-900 group-hover/item:text-emerald-800 group-focus-visible/item:text-emerald-800">
          {c[key].menu}
        </span>
        {c[key].menuDesc ? <span className="mt-0.5 block text-xs font-normal text-gray-500">{c[key].menuDesc}</span> : null}
      </Link>
    </li>
  )

  return (
    <div className="w-[640px] xl:w-[720px] overflow-hidden rounded-2xl border border-gray-200 bg-white normal-case whitespace-normal text-left shadow-lg">
      <div className="grid grid-cols-[1.35fr_1fr_0.8fr] gap-x-4 p-4 xl:p-5">
        <section aria-labelledby="menu-attars">
          <h3 id="menu-attars" className="px-2.5 pb-1.5 text-xs font-semibold text-gray-500">
            {t.nav.menuAttars}
          </h3>
          <ul className="grid grid-cols-1 gap-0.5">{ATTARS.map(item)}</ul>
        </section>

        <section aria-labelledby="menu-perfumes" className="border-l border-gray-100 pl-4">
          <h3 id="menu-perfumes" className="px-2.5 pb-1.5 text-xs font-semibold text-gray-500">
            {t.nav.menuPerfumes}
          </h3>
          <ul className="grid grid-cols-1 gap-0.5">{PERFUMES.map(item)}</ul>
        </section>

        <section aria-labelledby="menu-scents" className="border-l border-gray-100 pl-4">
          <h3 id="menu-scents" className="px-2.5 pb-1.5 text-xs font-semibold text-gray-500">
            {t.nav.menuByScent}
          </h3>
          <ul className="grid grid-cols-1 gap-0.5">
            {SCENTS.map((id) => (
              <li key={id}>
                <Link
                  href={`/scents/${id}`}
                  className="block rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-700 transition-colors duration-150 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:bg-emerald-50 focus-visible:text-emerald-800 focus-visible:outline-none"
                >
                  {t.nav.scentNames[id]}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-5 py-3">
        <Link
          href="/new-arrivals"
          className="rounded-lg px-2 py-1 text-sm font-medium text-gray-700 transition-colors hover:text-emerald-800 hover:underline focus-visible:outline-none focus-visible:underline"
        >
          {t.drawer.newArrivals}
        </Link>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-800 hover:underline focus-visible:outline-none focus-visible:underline"
        >
          {t.nav.menuAll}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
