import type { Metadata } from "next"
import { absoluteUrl, languageAlternates, ogLocale, pageLang } from "@/i18n/server"
import { PreOrderNoteProvider } from "@/components/ReusableUI/PreOrder"
import { scentGuideOpen } from "@/lib/blog"
import { getStorefrontSettings } from "@/lib/storefrontSettings"

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: { params: Props["params"] }): Promise<Metadata> {
  const { t, locale } = await pageLang(params)
  // search engines see the page only once it is open to everyone
  const live = await scentGuideOpen()
  return {
    title: t.kw.metaTitle,
    description: t.kw.metaDescription,
    alternates: languageAlternates("/ai", locale),
    openGraph: {
      title: t.kw.metaTitle,
      description: t.kw.metaDescription,
      url: absoluteUrl("/ai", locale),
      ...ogLocale(locale),
      images: [{ url: "/banners/share.jpg", width: 1200, height: 630, alt: t.home.ogAlt }],
    },
    robots: live ? { index: true, follow: true } : { index: false, follow: false },
  }
}

// The chat fills the whole screen and has its own header, so it sits outside the (StoreFront) group:
// no shop menu, footer or bottom bar here.
export default async function AiLayout({ children, params }: Props) {
  const { lang } = await params
  const { preOrder } = await getStorefrontSettings()
  return <PreOrderNoteProvider note={lang === "bn" ? preOrder.leadText.bn : preOrder.leadText.en}>{children}</PreOrderNoteProvider>
}
