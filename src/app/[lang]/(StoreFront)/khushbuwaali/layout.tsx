import type { Metadata } from "next"
import { pageLang, absoluteUrl } from "@/i18n/server"
import { apiFetch } from "@/lib/apiFetch"

/** Search engines see the page only once it is open to everyone (in preview it is hidden). */
async function khushbuwaaliIsLive(): Promise<boolean> {
  try {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/consultant/config`, { next: { revalidate: 300 } }, 4000)
    const body = (await res.json()) as { data?: { open?: boolean } }
    return body.data?.open === true
  } catch {
    return false
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t, locale } = await pageLang(params)
  const live = await khushbuwaaliIsLive()
  return {
    title: t.kw.metaTitle,
    description: t.kw.metaDescription,
    alternates: { canonical: absoluteUrl("/khushbuwaali", locale) },
    robots: live ? { index: true, follow: true } : { index: false, follow: false },
  }
}

export default function KhushbuwaaliLayout({ children }: { children: React.ReactNode }) {
  return children
}
