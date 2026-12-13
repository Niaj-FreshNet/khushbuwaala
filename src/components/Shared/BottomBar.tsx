"use client"

import type React from "react"
import Link from "@/i18n/client"
import { usePlainPathname as usePathname, useT } from "@/i18n/client"
import { Home, ShoppingBag, Heart, MessageCircle, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { useEffect, useRef, useState } from "react"
import { useAuth } from "@/redux/store/hooks/useAuth"
import { useGuideOpen } from "@/lib/scentGuide"

type NavItem = {
  key: string
  label: string
  path: string
  ariaLabel: string
  icon: React.ReactNode
  /** drawn as a filled button: the one thing on the bar we want tried */
  strong?: boolean
}

function useIsMobileUA() {
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    setIsMobile(/iPhone|iPad|iPod|Android/i.test(navigator.userAgent))
  }, [])
  return isMobile
}

function useHideOnScroll() {
  const [visible, setVisible] = useState(true)
  const lastY = useRef(0)
  const ticking = useRef(false)

  useEffect(() => {
    const onScroll = () => {
      if (ticking.current) return
      ticking.current = true

      requestAnimationFrame(() => {
        const y = window.scrollY || 0
        const goingDown = y > lastY.current
        const pastThreshold = y > 120
        setVisible(!(goingDown && pastThreshold))
        lastY.current = y
        ticking.current = false
      })
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return visible
}

/** `guideOpen` comes from the server, so the scent guide is on the bar from the first frame. */
export default function BottomBar({ guideOpen = false }: { guideOpen?: boolean }) {
  const pathname = usePathname()
  const b = useT().bottomBar
  const isMobileDevice = useIsMobileUA()
  const isVisible = useHideOnScroll()
  const { user } = useAuth()
  const guideHere = useGuideOpen(!guideOpen) // a preview key on this device

  const haptic = (ms: number) => {
    if (isMobileDevice && "vibrate" in navigator) navigator.vibrate(ms)
  }

  const isActive = (path: string) => {
    if (path === "/") return pathname === "/"
    return pathname.startsWith(path)
  }

  // Determine path, icon, and label based on authentication status
  const profilePath = user ? "/my-account" : "/login"
  const profileLabel = user ? b.profile : b.login

  const navItems: NavItem[] = [
      { key: "home", label: b.home, path: "/", ariaLabel: b.homeAria, icon: <Home className="h-5 w-5" /> },
      { key: "shop", label: b.shop, path: "/shop", ariaLabel: b.shopAria, icon: <ShoppingBag className="h-5 w-5" /> },
      ...(guideOpen || guideHere
        ? [{ key: "guide", label: b.guide, path: "/ai", ariaLabel: b.guideAria, icon: <MessageCircle className="h-4.5 w-4.5" />, strong: true }]
        : []),
      { key: "wishlist", label: b.wishlist, path: "/wishlist", ariaLabel: b.wishlistAria, icon: <Heart className="h-5 w-5" /> },
      {
        key: "profile",
        label: profileLabel,
        path: profilePath,
        ariaLabel: user ? b.profileAria : b.loginAria,
        icon: <User className="h-5 w-5" />,
      },
  ]

  // Product and checkout pages have their own bottom action bar, and the chat
  // page (/ai) has no bar at all. This check sits after every hook so the number of hooks never changes between pages.
  if (pathname.startsWith("/product/") || pathname.startsWith("/checkout")) return null

  return (
    <>
      <nav
        className={cn(
          "fixed lg:hidden left-0 right-0 bottom-0 z-50 border-t border-gray-200 bg-white shadow-[0_-6px_16px_-12px_rgba(0,0,0,0.35)]",
          "transition-transform duration-200 ease-out motion-reduce:transition-none",
          isVisible ? "translate-y-0" : "translate-y-full"
        )}
        aria-label={b.label}
      >
        {/* The bar is exactly as tall as its content, so sliding it down hides all of it
            (a strip of the active tab used to stay on screen) */}
        <div className="mx-auto flex h-14 max-w-7xl items-stretch px-1">
          {navItems.map((item) => {
            const active = isActive(item.path)
            const inner = (
              <span
                className={cn(
                  "flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-xl transition-colors duration-150",
                  active || item.strong ? "text-emerald-700" : "text-gray-600"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150",
                    active && "bg-emerald-50",
                    item.strong && "w-10 rounded-lg bg-emerald-700 text-white"
                  )}
                >
                  {item.icon}
                </span>
                <span className="whitespace-nowrap text-[11px] font-semibold leading-none">{item.label}</span>
              </span>
            )
            return (
              <Link
                key={item.key}
                href={item.path}
                aria-label={item.ariaLabel}
                aria-current={active ? "page" : undefined}
                onClick={() => haptic(30)}
                className={cn("min-w-0 py-1 active:scale-[0.97] transition-transform duration-150 min-h-0!", item.strong ? "flex-[1.5]" : "flex-1")}
              >
                {inner}
              </Link>
            )
          })}
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>
    </>
  )
}