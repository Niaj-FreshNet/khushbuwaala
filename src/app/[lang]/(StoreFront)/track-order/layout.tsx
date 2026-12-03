import type { Metadata } from "next"
import { pageLang, languageAlternates, ogLocale } from "@/i18n/server"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { locale, t } = await pageLang(params)
  const k = t.track
  return {
    title: k.metaTitle,
    description: k.metaDescription,
    openGraph: {
      title: `${k.title} | ${t.common.siteName}`,
      description: k.metaDescription,
      type: "website",
      ...ogLocale(locale),
      siteName: t.common.siteName,
    },
    twitter: { card: "summary", title: `${k.title} | ${t.common.siteName}`, description: k.metaDescription },
    robots: { index: true, follow: true },
    alternates: languageAlternates("/track-order", locale),
  }
}

export default function TrackOrderLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Track Order",
            description: "Track your order by ID and view its current status.",
          }),
        }}
      />
    </>
  )
}
