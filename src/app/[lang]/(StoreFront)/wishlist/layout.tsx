import type { Metadata } from "next"
import { pageLang } from "@/i18n/server"

// A personal page: nothing here for search engines.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageLang(params)
  return {
    title: t.wishlist.metaTitle,
    description: t.wishlist.emptyHint,
    robots: { index: false, follow: true },
  }
}

export default function WishlistLayout({ children }: { children: React.ReactNode }) {
  return children
}
