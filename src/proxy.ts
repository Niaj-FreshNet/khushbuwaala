// Language routing (runs before every page request).
//
// - "/shop" stays the English address: it is served from the English pages (internally /en/shop)
//   without changing the address bar, so every old link and Google result keeps working.
// - "/bn/shop" is the Bangla page.
// - "/en/shop" is never shown: it redirects to "/shop" (one address per page for Google).
// - A shopper who chose বাংলা (cookie kw_lang=bn) and opens an English address is sent to the
//   Bangla one. Search engines carry no cookie, so they always see the address they asked for.
import { NextResponse, type NextRequest } from "next/server"
import { LOCALE_COOKIE } from "@/i18n/config"

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|lighthouse|preview/i

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice(3) || "/"
    return NextResponse.redirect(url, 308)
  }

  if (pathname === "/bn" || pathname.startsWith("/bn/")) return NextResponse.next()

  const wantsBangla = request.cookies.get(LOCALE_COOKIE)?.value === "bn"
  const isPageVisit = request.method === "GET" && !request.headers.get("next-router-prefetch") && !BOT.test(request.headers.get("user-agent") || "")
  if (wantsBangla && isPageVisit) {
    const url = request.nextUrl.clone()
    url.pathname = pathname === "/" ? "/bn" : `/bn${pathname}`
    return NextResponse.redirect(url, 307)
  }

  const url = request.nextUrl.clone()
  url.pathname = `/en${pathname === "/" ? "" : pathname}`
  url.search = search
  return NextResponse.rewrite(url)
}

export const config = {
  // pages only: not the Next.js files, API, images, sitemap, robots or anything with a file ending
  matcher: ["/((?!_next/|api/|sitemap.xml|robots.txt|favicon.ico|.*\\.[a-zA-Z0-9]{2,5}$).*)"],
}
