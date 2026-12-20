import type React from "react"
import type { Metadata, Viewport } from "next"
import { Hind_Siliguri, Inter, Marcellus, Noto_Serif_Bengali } from "next/font/google"
import { notFound } from "next/navigation"
import Script from "next/script"
import "../globals.css"
import { siteConfig } from "@/config/site"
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
  // not preloaded: on English pages it only draws the Taka sign, so it must not compete with the
  // main picture and the text font for the first bytes on a slow phone connection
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

// SEO: Structured Data for Khushbuwaala Navigation (moved from navbar)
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

// SEO: Enhanced Structured Data for Organization (moved from footer)
// Organization data for search engines. Only what the site itself states: the showroom address
// (Stores page), the public phone and email, and the social pages linked in the footer.
// Opening hours are left out until the owner confirms them.
const organizationStructuredData = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Khushbuwaala",
  url: "https://khushbuwaala.com",
  logo: "https://khushbuwaala.com/images/khushbuwaala.webp",
  description: "Perfume oils, Arabian attars and oud from Dhaka, Bangladesh. Khushbuwaala since 2020.",
  foundingDate: "2020",
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+8801777152588",
    contactType: "customer service",
    email: "khushbuwaala@gmail.com",
    areaServed: "BD",
    availableLanguage: ["English", "Bengali"],
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: "Shop-G/138, Eastern Banabithi Shopping Complex, South Banasree",
    addressLocality: "Khilgaon, Dhaka",
    postalCode: "1219",
    addressCountry: "BD",
  },
  sameAs: [
    "https://facebook.com/khushbuwaala",
    "https://www.instagram.com/khushbuwaala_perfumes",
    "https://www.youtube.com/@khushbuwaala_perfumes",
  ],
}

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
      url: siteConfig.url,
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

        {/* SEO: Structured Data for Website */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: siteConfig.name,
              url: siteConfig.url,
              description: siteConfig.description,
              potentialAction: {
                "@type": "SearchAction",
                target: `${siteConfig.url}/shop?q={search_term_string}`,
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />

        {/* SEO: Structured Data for Navigation */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(navigationStructuredData),
          }}
        />

        {/* SEO: Enhanced Structured Data for Organization */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationStructuredData),
          }}
        />

        <LocaleProvider locale={lang}>
          <Providers>{children}</Providers>
        </LocaleProvider>
      </body>
    </html>
  )
}
