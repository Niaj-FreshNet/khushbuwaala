import type { Metadata } from "next"
import PolicyPage from "@/components/Policy/PolicyPage"
import { getPolicyPage } from "@/lib/policyPages"
import { absoluteUrl, languageAlternates, ogLocale, pageLang } from "@/i18n/server"

// The text is edited in admin → Website → Policy pages (Super Admin) and shows here within about
// 2 minutes. If the shop cannot reach the API it shows the built-in text (src/lib/policyPages.defaults.ts).
export const revalidate = 120

const SLUG = "terms-conditions"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { locale } = await pageLang(params)
  const { content, translated } = await getPolicyPage(SLUG, locale)
  return {
    title: content.seoTitle || content.title,
    description: content.seoDescription,
    // a Bangla copy that still shows the English text points Google to the English page
    alternates: languageAlternates("/terms-conditions", locale, translated),
    openGraph: {
      title: content.seoTitle || content.title,
      description: content.seoDescription,
      url: absoluteUrl("/terms-conditions", translated ? locale : "en"),
      ...ogLocale(locale),
    },
  }
}

export default async function TermsConditions({ params }: { params: Promise<{ lang: string }> }) {
  const { locale } = await pageLang(params)
  return <PolicyPage slug={SLUG} page={await getPolicyPage(SLUG, locale)} />
}
