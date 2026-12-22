import type React from "react"
import type { Metadata, Viewport } from "next"
import { Hind_Siliguri, Inter, Marcellus, Noto_Serif_Bengali } from "next/font/google"
import { notFound } from "next/navigation"
import Script from "next/script"
import "../globals.css"
import { siteConfig } from "@/config/site"
import { ldJson, siteGraph } from "@/lib/structuredData"
import { Providers } from "@/lib/Providers"
import { isLocale, LOCALES, HTML_LANG } from "@/i18n/config"
import { LocaleProvider } from "@/i18n/client"
import { getDict, ogLocale } from "@/i18n/server"

// English Font
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

// Bangla Serif Font
const notoSerifBengali = Noto_Serif_Bengali({
  weight: ["400", "500", "600", "700"],
  subsets: ["bengali"],
  variable: "--font-noto-serif-bengali",
  display: "swap",
  // not preloaded: downloaded only where Bangla text is on an English page (a review, a product
  // described in Bangla). The Taka sign has its own small font ("Kw Taka" in globals.css)
  preload: false,
})

// Bangla pages: a clear, modern Bangla text face (the serif above stays for the Taka sign on English
// pages). Not preloaded: the browser only downloads it where Bangla letters are on the page.
const hindSiliguri = Hind_Siliguri({
  weight: ["400", "500", "600", "700"],
  subsets: ["bengali"],
  variable: "--font-hind-siliguri",
  display: "swap",
  preload: false,
})

// Banner titles only (class kw-display). One weight, one small file.
const marcellus = Marcellus({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-marcellus",
  display: "swap",
})

const GTM_ID = "GTM-KDFMX5QL"

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }))
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  const locale = isLocale(lang) ? lang : "en"
  const t = getDict(locale)
  return {
    metadataBase: new URL("https://khushbuwaala.com"),
    title: {
      default: t.meta.siteTitle,
      template: `%s | ${locale === "bn" ? "খুশবুওয়ালা" : siteConfig.name}`,
    },
    description: t.meta.siteDescription,
    keywords: siteConfig.keywords,
    authors: siteConfig.authors,
    creator: siteConfig.creator,
    publisher: siteConfig.publisher,
    robots: "index, follow",
    // No canonical/hreflang here: every page sets its own. A default here would hand the home page's
    // canonical to any page that forgot one (404 pages, account pages), telling Google they are the home page.
    openGraph: {
      title: t.meta.ogTitle,
      description: t.meta.siteDescription,
      // no url here: a page without its own would share the home page's address in previews
      siteName: siteConfig.name,
      images: [
        {
          url: siteConfig.ogImage,
          width: 1200,
          height: 630,
          alt: t.meta.ogAlt,
        },
      ],
      ...ogLocale(locale),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: t.meta.ogTitle,
      description: t.meta.siteDescription,
      images: [siteConfig.twitterImage],
    },
  }
}

export const viewport: Viewport = {
  themeColor: siteConfig.themeColor,
  // Tells browsers the site is light only, so they do not darken it on their own or draw dark
  // form fields, scrollbars and autofill when the phone is in dark mode.
  colorScheme: "only light",
  width: "device-width",
  initialScale: 1,
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()

  return (
    <html
      lang={HTML_LANG[lang]}
      suppressHydrationWarning
      className={`${inter.variable} ${notoSerifBengali.variable} ${hindSiliguri.variable} ${marcellus.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />

        <Script
          id="gtm-script"
          strategy="lazyOnload"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`,
          }}
        />
      </head>

      <body
        className={`min-h-screen text-foreground bg-background font-sans antialiased`}      >
        {/* Google Tag Manager (noscript) - immediately after opening <body> */}
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>

        {/* Search engines: the website and the business behind it (one graph, see lib/structuredData) */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(siteGraph(lang)) }} />

        <LocaleProvider locale={lang}>
          <Providers>{children}</Providers>
        </LocaleProvider>
      </body>
    </html>
  )
}
