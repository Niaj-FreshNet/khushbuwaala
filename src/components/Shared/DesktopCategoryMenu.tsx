"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link, { useLocale, useT } from "@/i18n/client"
import { fill } from "@/i18n/format"
import { ChevronRight } from "lucide-react"
import type { Messages } from "@/i18n/messages/en"
import { apiFetch } from "@/lib/apiFetch"
import { pickStartingVariant } from "@/lib/productPricing"
import type { DiscoveryItem } from "@/lib/discovery"
import { cn } from "@/lib/utils"

type CollectionKey = keyof Messages["collections"]
type FacetKey = "category" | "families" | "notes"
/** ids: what the entry's page shows (a collection page may cover several categories) */
type Entry = { id: string; facet: FacetKey; href: string; ids: string[] }
type TabId = "attars" | "perfumes" | "gifts" | "scents" | "notes"

// Grouped the way the category plan reads (KHUSHBUWAALA_CATEGORY_PLAN.md). Only collections that
// have products: /brand-attar, /designer-perfumes, /niche-perfumes and /accessories join when stocked.
// Pages that show more than their own category, as in src/config/collections.ts `locked`
// (that file reads server-only wording, so it cannot be imported here).
const PAGE_COVERS: Partial<Record<CollectionKey, string[]>> = {
  "brand-perfumes": ["arabian-perfumes", "designer-perfumes", "niche-perfumes", "brand-perfumes"],
}
const cat = (id: CollectionKey): Entry => ({
  id,
  facet: "category",
  href: `/${id}`,
  ids: PAGE_COVERS[id] ?? [id],
})
const TABS: { id: TabId; entries: Entry[]; columns: 1 | 2 }[] = [
  {
    id: "attars",
    columns: 1,
    entries: [cat("inspired-perfume-oil"), cat("oriental-attar"), cat("floral-attar"), cat("musk-attar"), cat("oud-attar"), cat("natural-attar")],
  },
  { id: "perfumes", columns: 1, entries: [cat("brand-perfumes"), cat("arabian-perfumes")] },
  { id: "gifts", columns: 1, entries: [cat("gifts-and-packages")] },
  {
    id: "scents",
    columns: 2,
    // ids match src/config/scentPages.ts (/scents/<id>)
    entries: ["fresh", "citrus", "floral", "fruity", "sweet", "woody", "musky", "spicy"].map((id) => ({ id, facet: "families", href: `/scents/${id}`, ids: [id] })),
  },
  {
    id: "notes",
    columns: 2,
    entries: ["oud", "rose", "musk", "amber", "vanilla", "sandalwood", "jasmine", "saffron"].map((id) => ({ id, facet: "notes", href: `/notes/${id}`, ids: [id] })),
  },
]

// One copy per page visit: counts once, three popular products per entry.
const API = process.env.NEXT_PUBLIC_API_URL
let countsCache: Promise<Record<string, number>> | null = null
const previewCache = new Map<string, Promise<DiscoveryItem[]>>()
// previews already loaded, so going back to a row shows its products at once instead of a placeholder
const previewDone = new Map<string, DiscoveryItem[]>()

const keyOf = (e: Entry) => `${e.facet}:${e.id}`

function loadCounts(): Promise<Record<string, number>> {
  countsCache ??= apiFetch(`${API}/discover?limit=1`)
    .then((r) => (r.ok ? r.json() : null))
    .then((body) => {
      const out: Record<string, number> = {}
      for (const facet of ["category", "families", "notes"] as const) {
        for (const f of (body?.facets?.[facet] ?? []) as { id: string; count: number }[]) out[`${facet}:${f.id}`] = f.count
      }
      return out
    })
    .catch(() => {
      countsCache = null
      return {}
    })
  return countsCache
}

function loadPreview(e: Entry): Promise<DiscoveryItem[]> {
  const key = keyOf(e)
  let p = previewCache.get(key)
  if (!p) {
    p = apiFetch(`${API}/discover?${e.facet}=${e.ids.map(encodeURIComponent).join(",")}&sort=popular&inStock=1&limit=8`)
      .then((r) => (r.ok ? r.json() : null))
      // a product published without a photo would leave a blank tile: the next popular one shows instead
      .then((body) => {
        const list = Array.isArray(body?.data) ? (body.data as DiscoveryItem[]).filter((p) => p.primaryImage).slice(0, 3) : []
        previewDone.set(key, list)
        return list
      })
      .catch(() => {
        previewCache.delete(key)
        return []
      })
    previewCache.set(key, p)
  }
  return p
}

/** Price and size a product card would show: the starting size, with a running sale taken off. */
function cardPrice(item: DiscoveryItem): { price: number; size: string } | null {
  const v = pickStartingVariant(item.variants)
  if (!v || typeof v.price !== "number") return null
  let price = v.price
  const d = item.discount
  if (d?.type === "percentage") price = Math.round(price * (1 - d.value / 100))
  else if (d?.type === "fixed") price = Math.round(price - d.value)
  const unit = String(v.unit ?? "").toLowerCase()
  return { price: Math.max(0, price), size: v.size && unit ? `${v.size} ${unit}` : "" }
}

/**
 * The panel that opens under "Categories" on computers: groups on the left, their collections in
 * the middle, and the three most popular perfumes of whatever the pointer is on at the right.
 * It opens on hover or keyboard focus (CSS, so it works before the page's scripts run); the counts
 * and pictures load the first time it opens.
 */
type MenuProps = {
  /** the pointer or keyboard has reached "Categories": load the data */
  open?: boolean
  /** a link was chosen: the header hides the panel until the pointer leaves */
  onChosen?: () => void
}

export function DesktopCategoryMenu({ open = false, onChosen }: MenuProps) {
  const t = useT()
  const bangla = useLocale() === "bn"
  const m = t.nav.mega
  const [tab, setTab] = useState<TabId>("attars")
  const [focus, setFocus] = useState<Entry>(TABS[0].entries[0])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [items, setItems] = useState<DiscoveryItem[] | null>(null)
  const [touched, setTouched] = useState(false)
  // the menu loads its data once the pointer or keyboard reaches "Categories", not on page load
  const awake = open || touched
  const want = useRef(keyOf(TABS[0].entries[0]))
  const tabTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (tabTimer.current) clearTimeout(tabTimer.current)
  }, [])

  const nameOf = useCallback(
    (e: Entry): string =>
      e.facet === "category" ? t.collections[e.id as CollectionKey].menu : e.facet === "families" ? m.scents[e.id as keyof typeof m.scents] : m.notes[e.id as keyof typeof m.notes],
    [t, m]
  )
  const hintOf = (e: Entry): string => (e.facet === "category" ? t.collections[e.id as CollectionKey].menuDesc : "")

  // the panel's first opening wakes it: counts once, then the preview of what is pointed at
  useEffect(() => {
    if (!awake) return
    let live = true
    loadCounts().then((c) => live && setCounts(c))
    return () => {
      live = false
    }
  }, [awake])

  useEffect(() => {
    if (!awake) return
    const key = keyOf(focus)
    want.current = key
    const ready = previewDone.get(key)
    if (ready) {
      setItems(ready)
      return
    }
    // a short wait, so sweeping the pointer across the list does not load every row
    const timer = setTimeout(() => {
      loadPreview(focus).then((list) => {
        if (want.current === key) setItems(list)
      })
    }, 120)
    return () => clearTimeout(timer)
  }, [awake, focus])

  const pickTab = (id: TabId) => {
    if (tabTimer.current) clearTimeout(tabTimer.current)
    if (id === tab) return
    const first = TABS.find((x) => x.id === id)!.entries[0]
    setTab(id)
    setItems(previewDone.get(keyOf(first)) ?? null)
    setFocus(first)
  }
  // The pointer has to rest on a group for a moment before it opens, so crossing the other
  // groups on the way to the right-hand side does not switch the panel under the customer.
  const pointTab = (id: TabId) => {
    if (tabTimer.current) clearTimeout(tabTimer.current)
    tabTimer.current = setTimeout(() => pickTab(id), 90)
  }
  const pickEntry = (e: Entry) => {
    if (keyOf(e) === keyOf(focus)) return
    setItems(previewDone.get(keyOf(e)) ?? null)
    setFocus(e)
  }

  const active = TABS.find((x) => x.id === tab)!
  const focusName = nameOf(focus)

  return (
    <div
      onMouseEnter={() => setTouched(true)}
      onFocus={() => setTouched(true)}
      className="grid grid-cols-[200px_minmax(0,1fr)_minmax(0,1.15fr)] xl:grid-cols-[220px_minmax(0,1fr)_minmax(0,1.2fr)] min-h-[400px] overflow-hidden rounded-2xl border border-gray-200 bg-white text-left normal-case whitespace-normal shadow-lg"
    >
      {/* Groups */}
      <div className="flex flex-col border-r border-gray-100 bg-gray-50 py-3">
        <ul role="tablist" aria-orientation="vertical" className="flex-1">
          {TABS.map((x) => {
            const on = x.id === tab
            return (
              <li key={x.id}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onMouseEnter={() => pointTab(x.id)}
                  onMouseLeave={() => tabTimer.current && clearTimeout(tabTimer.current)}
                  onFocus={() => pickTab(x.id)}
                  onClick={() => pickTab(x.id)}
                  className={cn(
                    "flex w-full items-center justify-between border-l-2 px-4 py-2.5 text-left text-sm font-semibold transition-colors duration-150 focus-visible:outline-none",
                    on ? "border-emerald-700 bg-white text-emerald-800" : "border-transparent text-gray-700 hover:bg-white hover:text-gray-900 focus-visible:bg-white"
                  )}
                >
                  {m.tabs[x.id]}
                  <ChevronRight className={cn("h-4 w-4 shrink-0", on ? "text-emerald-700" : "text-gray-300")} aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
        <div className="mt-3 border-t border-gray-200 px-4 pt-3 space-y-1.5">
          <Link onClick={onChosen} href="/new-arrivals" className="block text-sm font-medium text-gray-700 hover:text-emerald-800 hover:underline">
            {t.drawer.newArrivals}
          </Link>
          <Link onClick={onChosen} href="/shop" className="block text-sm font-semibold text-emerald-700 hover:text-emerald-800 hover:underline">
            {m.all}
          </Link>
        </div>
      </div>

      {/* Collections of the group */}
      <div role="tabpanel" className="p-4 xl:p-5">
        <p className="px-2.5 pb-2 text-xs font-semibold text-gray-500">{m.heads[tab]}</p>
        <ul className={cn("grid gap-0.5", active.columns === 2 ? "grid-cols-2" : "grid-cols-1")}>
          {active.entries.map((e) => {
            const on = keyOf(e) === keyOf(focus)
            // a page covering several categories counts them all; nothing loaded yet shows no number
            const found = e.ids.map((id) => counts[`${e.facet}:${id}`]).filter((x): x is number => typeof x === "number")
            const n = found.length ? found.reduce((a, b) => a + b, 0) : undefined
            const hint = hintOf(e)
            return (
              <li key={keyOf(e)}>
                <Link
                  href={e.href}
                  onClick={onChosen}
                  onMouseEnter={() => pickEntry(e)}
                  onFocus={() => pickEntry(e)}
                  className={cn(
                    "flex items-start justify-between gap-3 rounded-lg px-2.5 transition-colors duration-150 focus-visible:outline-none",
                    hint ? "py-2" : "py-1.5",
                    on ? "bg-emerald-50" : "hover:bg-gray-50"
                  )}
                >
                  <span className="min-w-0">
                    <span className={cn("block text-sm font-semibold", on ? "text-emerald-800" : "text-gray-900")}>{nameOf(e)}</span>
                    {hint ? <span className="mt-0.5 block text-xs font-normal text-gray-500">{hint}</span> : null}
                  </span>
                  {typeof n === "number" ? <span className="shrink-0 pt-0.5 text-xs font-medium tabular-nums text-gray-500">{n}</span> : null}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Most popular of what is pointed at */}
      <div className="border-l border-gray-100 p-4 xl:p-5">
        <div className="flex items-baseline justify-between gap-3 pb-3">
          <p className="truncate text-xs font-semibold text-gray-500">{fill(m.popularIn, { name: focusName })}</p>
          <Link onClick={onChosen} href={focus.href} className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline">
            {m.seeAll}
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <ul className="grid grid-cols-3 gap-3">
          {items === null
            ? [0, 1, 2].map((i) => (
                <li key={i} aria-hidden="true">
                  <div className="aspect-square w-full animate-pulse rounded-xl bg-gray-100" />
                  <div className="mt-2 h-3.5 w-4/5 animate-pulse rounded-md bg-gray-100" />
                  <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded-md bg-gray-100" />
                </li>
              ))
            : items.map((p) => {
                const price = cardPrice(p)
                const name = bangla && p.nameBn ? p.nameBn : p.name
                return (
                  <li key={p.id}>
                    <Link onClick={onChosen} href={`/product/${p.slug}`} className="group/p block focus-visible:outline-none">
                      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gray-50">
                        {p.primaryImage ? (
                          <Image src={p.primaryImage} alt={name} fill sizes="140px" className="object-cover transition-transform duration-300 group-hover/p:scale-[1.03]" />
                        ) : null}
                      </div>
                      <p className="mt-2 line-clamp-1 text-[13px] font-semibold text-gray-900 group-hover/p:text-emerald-800">{name}</p>
                      {price ? (
                        <p className="text-xs text-gray-600">
                          <span className="font-semibold text-gray-900">{"৳" + price.price.toLocaleString("en-US")}</span>
                          {price.size ? ` / ${price.size}` : ""}
                        </p>
                      ) : null}
                    </Link>
                  </li>
                )
              })}
        </ul>
        {items !== null && items.length === 0 ? <p className="text-sm text-gray-500">{m.none}</p> : null}
      </div>
    </div>
  )
}
