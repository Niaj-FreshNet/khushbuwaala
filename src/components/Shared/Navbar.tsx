"use client"

import { useState, useEffect, useMemo } from "react"
import Link, { useT } from "@/i18n/client"
import { fill } from "@/i18n/format"
import { LanguageSwitch } from "./LanguageSwitch"
import Image from "next/image"
import {
  Search,
  Heart,
  ShoppingCart,
  Menu,
  ChevronDown,
  Navigation,
  User,
  Star,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { NavbarClientWrapper } from "./NavbarClientWrapper"
import { cn } from "@/lib/utils"
import { useAuth } from "@/redux/store/hooks/useAuth"
import { NavGuideLink } from "@/components/Modules/Khushbuwaali/GuideDoors"

const navigationStructuredData = {
  "@context": "https://schema.org",
  "@type": "SiteNavigationElement",
  name: "Khushbuwaala Main Navigation",
  url: "https://khushbuwaala.com",
  hasPart: [
    {
      "@type": "WebPage",
      name: "Home",
      url: "https://khushbuwaala.com/",
      description: "Khushbuwaala homepage with featured perfumes and collections",
    },
    {
      "@type": "WebPage",
      name: "New Arrivals",
      url: "https://khushbuwaala.com/new-arrivals",
      description: "Latest perfume arrivals and new fragrance collections",
    },
    {
      "@type": "WebPage",
      name: "All Collection",
      url: "https://khushbuwaala.com/shop",
      description: "Complete collection of perfumes, attars, and fragrances",
    },
    {
      "@type": "WebPage",
      name: "For Women",
      url: "https://khushbuwaala.com/womens-perfume",
      description: "Exclusive perfume collection designed for women",
    },
    {
      "@type": "WebPage",
      name: "Gifts and Packages",
      url: "https://khushbuwaala.com/gifts-and-packages",
      description: "Perfect gift sets and perfume packages for special occasions",
    },
  ],
}

interface NavbarProps {
  notices?: string[]
  noticeInterval?: number
  /** the scent guide is open to customers: it gets a line on the announcement bar */
  guideOpen?: boolean
}

// Only collections that have products. /niche-perfumes and /accessories still exist for later
// (they show a friendly note and are hidden from Google); add them back here when stocked.
const categories = [
  { key: "inspired-perfume-oil", href: "/inspired-perfume-oil" },
  { key: "oriental-attar", href: "/oriental-attar" },
  { key: "artificial-oud", href: "/artificial-oud" },
  { key: "organic-attar", href: "/organic-attar" },
  { key: "brand-perfumes", href: "/brand-perfumes" },
  { key: "gifts-and-packages", href: "/gifts-and-packages" },
] as const

export function Navbar({ notices: ownerNotices, noticeInterval = 4000, guideOpen = false }: NavbarProps) {
  const t = useT()
  const guideNotice = t.kw.notice
  // an owner who cleared every message wants no bar at all
  const notices = useMemo(() => {
    const own = ownerNotices ?? t.nav.defaultNotices
    return guideOpen && own.length ? [guideNotice, ...own] : own
  }, [ownerNotices, t, guideOpen, guideNotice])
  const { user } = useAuth()
  const [currentNoticeIndex, setCurrentNoticeIndex] = useState(0)

  const accountHref = user ? "/my-account" : "/login"
  const accountTitle = user ? t.nav.myAccount : t.nav.login
  const AccountIcon = user ? User : User

  useEffect(() => {
    if (notices.length > 1) {
      const intervalId = setInterval(() => {
        setCurrentNoticeIndex((prevIndex) => (prevIndex + 1) % notices.length)
      }, noticeInterval)
      return () => clearInterval(intervalId)
    }
  }, [notices, noticeInterval])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(navigationStructuredData) }}
      />

      <NavbarClientWrapper>
        {({ handlers, counts, drawerOpen, cartBump }) => (
          <header
            className="sticky top-0 z-50 border-b border-gray-100 bg-white shadow-xs transition-all duration-300"
            role="banner"
          >
            {/* Announcement Bar */}
            {/* hidden when the owner has cleared every message in the admin panel */}
            {/* Plain colours written out here on purpose: on a Samsung phone the theme's gradient
                did not draw and the white text sat on a white bar. */}
            <div
              className={`relative overflow-hidden px-3 py-0 sm:px-4${notices.length === 0 ? " hidden" : ""}`}
              style={{
                backgroundColor: "#047857",
                backgroundImage: "linear-gradient(to right, #065f46, #059669, #047857)",
                color: "#ffffff",
              }}
            >
              <div className="relative flex items-center justify-center gap-2 text-[11px] sm:text-xs min-h-5 sm:min-h-6">
                <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-amber-300" />
                <span
                  key={currentNoticeIndex}
                  className="truncate text-center font-medium tracking-wide text-white"
                >
                  {notices[currentNoticeIndex % Math.max(1, notices.length)] === guideNotice ? (
                    <Link href="/scent-guide" className="underline underline-offset-2">{guideNotice}</Link>
                  ) : (
                    notices[currentNoticeIndex % Math.max(1, notices.length)]
                  )}
                </span>
                <Star
                  className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-amber-300"
                />
              </div>
            </div>

            {/* NAV: Responsive width system */}
            <nav
              className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8"
              aria-label="Main navigation"
            >
              {/* Mobile / Tablet (< lg) */}
              <div className="lg:hidden grid grid-cols-[1fr_auto_1fr] items-center gap-2 h-12 sm:h-13">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-xl hover:text-emerald-700 transition-colors"
                    aria-label={t.nav.openMenu}
                    onClick={handlers.toggleDrawer}
                  >
                    <Menu
                      className={`h-5 w-5 transition-transform duration-300 ${drawerOpen ? "rotate-90 scale-110" : ""
                        }`}
                    />
                  </Button>
                  <LanguageSwitch />
                </div>

                <div className="flex justify-center">
                  <Link
                    href="/"
                    className="inline-flex items-center transition-transform hover:scale-105"
                    title={t.nav.logoTitle}
                    aria-label={t.nav.homeLink}
                  >
                    <Image
                      src="/images/khushbuwaala.webp"
                      alt="Khushbuwaala"
                      className="h-7 sm:h-8 w-auto object-contain"
                      width={120}
                      height={34}
                      priority
                    />
                  </Link>
                </div>

                <div className="flex items-center justify-end gap-0.5 sm:gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handlers.openSearch}
                    className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl hover:bg-gray-100 text-gray-700"
                    aria-label={t.nav.search}
                  >
                    <Search className="h-4.5 w-4.5" />
                  </Button>

                  <Button
                    id="kw-cart-icon-mobile"
                    variant="ghost"
                    size="icon"
                    onClick={handlers.openCart}
                    className={cn(
                      "relative h-9 w-9 sm:h-10 sm:w-10 rounded-xl hover:bg-gray-100 text-gray-700",
                      cartBump && "animate-bounce ring-2 ring-emerald-600 bg-emerald-50 text-emerald-700"
                    )}
                    aria-label={fill(t.nav.cartCount, { n: counts.cart })}
                  >
                    <ShoppingCart className="h-4.5 w-4.5" />
                    <Badge className="absolute -top-1 -right-1 bg-red-500 text-white h-5 min-w-5 text-[11px] font-semibold flex items-center justify-center p-0.5 rounded-full border border-white">
                      {counts.cart > 99 ? "99+" : counts.cart}
                    </Badge>
                  </Button>
                </div>
              </div>

              {/* Desktop (lg+) */}
              <div className="hidden lg:flex items-center justify-between gap-4 xl:gap-8 h-13 sm:h-14">
                {/* Left: Logo */}
                <div className="flex items-center shrink-0">
                  <Link
                    href="/"
                    className="inline-flex items-center transition-transform hover:scale-105"
                    title={t.nav.logoTitle}
                  >
                    <Image
                      src="/images/khushbuwaala.webp"
                      alt="Khushbuwaala"
                      className="h-8.5 xl:h-9 w-auto object-contain"
                      width={130}
                      height={38}
                    />
                  </Link>
                </div>

                {/* Center: Navigation */}
                <div className="flex-1 flex justify-center min-w-0">
                  <ul
                    className="flex items-center justify-center gap-0.5 xl:gap-1.5 text-gray-800 font-semibold text-xs xl:text-sm whitespace-nowrap uppercase"
                  >
                    <li>
                      <Link
                        href="/"
                        className="px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 rounded-lg hover:text-emerald-700 hover:bg-gray-50 transition-colors"
                      >
                        {t.nav.home}
                      </Link>
                    </li>

                    <li>
                      <Link
                        href="/new-arrivals"
                        className="px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 rounded-lg hover:text-emerald-700 hover:bg-gray-50 transition-colors"
                      >
                        {t.nav.newIn}
                      </Link>
                    </li>

                    <li>
                      <Link
                        href="/shop"
                        className="px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 rounded-lg hover:text-emerald-700 hover:bg-gray-50 transition-colors"
                      >
                        {t.nav.shop}
                      </Link>
                    </li>

                    {/* Smooth Hover & Focus-Accessible Dropdown */}
                    <li className="relative group">
                      <button
                        type="button"
                        className="flex items-center gap-1 px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 text-xs xl:text-sm font-semibold rounded-lg text-gray-800 hover:text-emerald-700 focus-visible:text-emerald-700 focus-visible:outline-none group-hover:text-emerald-700 group-hover:bg-emerald-50/50 transition-colors duration-200"
                        aria-haspopup="true"
                        aria-expanded="false"
                      >
                        {t.nav.categories}
                        <ChevronDown className="h-3.5 w-3.5 transition-transform duration-300 ease-out group-hover:rotate-180 group-focus-within:rotate-180 text-gray-500 group-hover:text-emerald-700" />
                      </button>

                      {/* Dropdown Container */}
                      <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 opacity-0 translate-y-1.5 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-all duration-200 ease-out z-50">
                        <div className="w-56 rounded-xl border border-gray-100 bg-white/95 backdrop-blur-md p-1.5 shadow-[0_12px_30px_-8px_rgba(0,0,0,0.12)] ring-1 ring-black/5">
                          {categories.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              className="group/item flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium text-gray-700 transition-all duration-150 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:bg-emerald-50 focus-visible:text-emerald-800 focus-visible:outline-none"
                            >
                              <span>{t.collections[item.key].menu}</span>
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 opacity-0 -translate-x-1 transition-all duration-150 group-hover/item:opacity-100 group-hover/item:translate-x-0" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    </li>

                    <li>
                      <Link
                        href="/womens-perfume"
                        className="px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 rounded-lg hover:text-emerald-700 hover:bg-gray-50 transition-colors"
                      >
                        {t.nav.forWomen}
                      </Link>
                    </li>

                    <li>
                      <Link
                        href="/gifts-and-packages"
                        className="px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 rounded-lg hover:text-emerald-700 hover:bg-gray-50 transition-colors"
                      >
                        {t.nav.combo}
                      </Link>
                    </li>

                    <NavGuideLink known={guideOpen} className="block px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 rounded-lg hover:bg-emerald-50 transition-colors" />

                    <li className="hidden xl:block">
                      <Link
                        href="/contact"
                        className="px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 rounded-lg hover:text-emerald-700 hover:bg-gray-50 transition-colors"
                      >
                        {t.nav.contact}
                      </Link>
                    </li>
                  </ul>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-1 xl:gap-2 shrink-0">
                  <LanguageSwitch className="mr-1" />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handlers.openSearch}
                    className="h-9 w-9 rounded-lg hover:bg-gray-100 hover:text-emerald-700 text-gray-700"
                    aria-label={t.nav.search}
                    title={t.nav.searchShort}
                  >
                    <Search className="h-4 w-4 xl:h-4.5 xl:w-4.5" />
                  </Button>

                  <Link href="/track-order">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-lg hover:bg-gray-100 hover:text-emerald-700 text-gray-700"
                      aria-label={t.nav.trackOrder}
                      title={t.nav.trackOrder}
                    >
                      <Navigation className="h-4 w-4 xl:h-4.5 xl:w-4.5" />
                    </Button>
                  </Link>

                  <Link href="/wishlist">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="relative h-9 w-9 rounded-lg hover:bg-gray-100 hover:text-emerald-700 text-gray-700"
                      aria-label={fill(t.nav.wishlistCount, { n: counts.wishlist })}
                      title={t.nav.wishlist}
                    >
                      <Heart className="h-4 w-4 xl:h-4.5 xl:w-4.5" />
                      {counts.wishlist > 0 && (
                        <Badge className="absolute -top-0.5 -right-0.5 bg-rose-600 text-white text-[11px] font-semibold h-4.5 min-w-4.5 flex items-center justify-center p-0 rounded-full border border-white">
                          {counts.wishlist > 99 ? "99+" : counts.wishlist}
                        </Badge>
                      )}
                    </Button>
                  </Link>

                  <Button
                    id="kw-cart-icon-desktop"
                    variant="ghost"
                    size="icon"
                    onClick={handlers.openCart}
                    className={cn(
                      "relative h-9 w-9 rounded-lg hover:bg-gray-100 hover:text-emerald-700 text-gray-700",
                      cartBump && "animate-bounce ring-2 ring-emerald-600 bg-emerald-50 text-emerald-700"
                    )}
                    aria-label={fill(t.nav.cartCount, { n: counts.cart })}
                    title={t.nav.cart}
                  >
                    <ShoppingCart className="h-4 w-4 xl:h-4.5 xl:w-4.5" />
                    <Badge className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[11px] font-semibold h-4.5 min-w-4.5 flex items-center justify-center p-0 rounded-full border border-white">
                      {counts.cart > 99 ? "99+" : counts.cart}
                    </Badge>
                  </Button>

                  <Link href={accountHref}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-lg hover:bg-gray-100 hover:text-emerald-700 text-gray-700"
                      aria-label={accountTitle}
                      title={accountTitle}
                    >
                      <AccountIcon className="h-4 w-4 xl:h-4.5 xl:w-4.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </nav>
          </header>
        )}
      </NavbarClientWrapper>
    </>
  )
}