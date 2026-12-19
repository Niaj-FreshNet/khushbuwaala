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
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { NavbarClientWrapper } from "./NavbarClientWrapper"
import { cn } from "@/lib/utils"
import { useAuth } from "@/redux/store/hooks/useAuth"
import { NavGuideLink } from "@/components/Modules/Khushbuwaali/GuideDoors"
import { DesktopCategoryMenu } from "./DesktopCategoryMenu"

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

export function Navbar({ notices: ownerNotices, noticeInterval = 4000, guideOpen = false }: NavbarProps) {
  const t = useT()
  const guideNotice = t.kw.notice
  // set the first time the desktop Categories menu is pointed at: its panel then loads its data
  const [categoriesOpened, setCategoriesOpened] = useState(false)
  // set after a link in it is chosen or Escape is pressed: the panel stays shut until the pointer
  // leaves "Categories" (it opens on hover, so it would otherwise sit over the page just opened)
  const [categoriesShut, setCategoriesShut] = useState(false)
  // pointer over it or keyboard inside it: what aria-expanded reports (the opening itself is CSS)
  const [categoriesHover, setCategoriesHover] = useState(false)
  const [categoriesFocus, setCategoriesFocus] = useState(false)
  const shutCategories = () => {
    setCategoriesShut(true)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }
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
                <span
                  key={currentNoticeIndex}
                  className="truncate text-center font-medium tracking-wide text-white"
                >
                  {notices[currentNoticeIndex % Math.max(1, notices.length)] === guideNotice ? (
                    <Link href="/ai" className="underline underline-offset-2">{guideNotice}</Link>
                  ) : (
                    notices[currentNoticeIndex % Math.max(1, notices.length)]
                  )}
                </span>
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
              <div className="relative hidden lg:flex items-center justify-between gap-4 xl:gap-8 h-13 sm:h-14">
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
                    {/* static: the panel spans the whole header row, not just this item */}
                    <li
                      className="static group"
                      onMouseEnter={() => {
                        setCategoriesOpened(true)
                        setCategoriesHover(true)
                      }}
                      onMouseLeave={() => {
                        setCategoriesShut(false)
                        setCategoriesHover(false)
                      }}
                      onFocus={(e) => {
                        setCategoriesOpened(true)
                        setCategoriesFocus(true)
                        // arriving from outside opens it again
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setCategoriesShut(false)
                      }}
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setCategoriesFocus(false)
                      }}
                      onKeyDown={(e) => {
                        // Enter, Space or Down on "Categories" opens it again after Escape
                        if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                          if (categoriesShut) {
                            e.preventDefault()
                            setCategoriesShut(false)
                          }
                          return
                        }
                        if (e.key !== "Escape") return
                        setCategoriesShut(true)
                        // back to the button, so the keyboard carries on from where the menu was
                        ;(e.currentTarget.querySelector("button") as HTMLButtonElement | null)?.focus()
                      }}
                    >
                      <button
                        type="button"
                        className="flex items-center gap-1 px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 text-xs xl:text-sm font-semibold rounded-lg text-gray-800 hover:text-emerald-700 focus-visible:text-emerald-700 focus-visible:outline-none group-hover:text-emerald-700 group-hover:bg-emerald-50/50 transition-colors duration-200"
                        aria-haspopup="true"
                        aria-expanded={(categoriesHover || categoriesFocus) && !categoriesShut}
                      >
                        {t.nav.categories}
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-transform duration-300 ease-out text-gray-500 group-hover:text-emerald-700",
                            !categoriesShut && "group-hover:rotate-180 group-focus-within:rotate-180"
                          )}
                        />
                      </button>

                      {/* Dropdown Container */}
                      <div
                        className={cn(
                          // Closed: hidden (so its links are not in the Tab order) after a 200ms grace period,
                          // so a pointer that slips out for a moment does not lose the menu.
                          // before: an invisible bridge over the strip between the button and the panel,
                          // live only while the panel is open, so moving the pointer down keeps it open.
                          "absolute inset-x-0 top-full pt-1 z-50 invisible opacity-0 translate-y-1 delay-200 transition-[opacity,transform,visibility] duration-150 ease-out before:absolute before:inset-x-0 before:bottom-full before:h-5",
                          !categoriesShut &&
                            "group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-hover:delay-100 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:delay-0"
                        )}
                      >
                        <DesktopCategoryMenu open={categoriesOpened} onChosen={shutCategories} />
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

                    <NavGuideLink known={guideOpen} className="block px-1.5 xl:px-2.5 2xl:px-3.5 py-1.5 rounded-lg text-emerald-700 hover:bg-gray-50 transition-colors" />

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