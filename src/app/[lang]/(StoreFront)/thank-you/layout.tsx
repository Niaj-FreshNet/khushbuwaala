import type { Metadata } from "next"
import { pageLang } from "@/i18n/server"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageLang(params)
  return {
    title: t.thankYou.title,
    robots: { index: false, follow: false },
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
