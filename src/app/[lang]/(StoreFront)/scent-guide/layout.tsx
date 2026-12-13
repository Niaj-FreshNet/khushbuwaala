import type { Metadata } from "next"
import { absoluteUrl, languageAlternates, ogLocale, pageLang } from "@/i18n/server"
import { scentGuideOpen } from "@/lib/blog"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t, locale } = await pageLang(params)
  // search engines see the page only once it is open to everyone
  const live = await scentGuideOpen()
  return {
    title: t.kw.metaTitle,
    description: t.kw.metaDescription,
    alternates: languageAlternates("/scent-guide", locale),
    openGraph: {
      title: t.kw.metaTitle,
      description: t.kw.metaDescription,
      url: absoluteUrl("/scent-guide", locale),
      ...ogLocale(locale),
      images: [{ url: "/hero1desktop11.webp", alt: t.home.ogAlt }],
    },
    robots: live ? { index: true, follow: true } : { index: false, follow: false },
  }
}

export default function KhushbuwaaliLayout({ children }: { children: React.ReactNode }) {
  return children
}
