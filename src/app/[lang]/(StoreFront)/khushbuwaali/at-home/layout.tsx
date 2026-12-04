import type { Metadata } from "next"
import { pageLang, absoluteUrl } from "@/i18n/server"
import { apiFetch } from "@/lib/apiFetch"

async function homeVisitsLive(): Promise<boolean> {
  try {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/home-visits/options`, { next: { revalidate: 300 } }, 4000)
    const body = (await res.json()) as { data?: { open?: boolean } }
    return body.data?.open === true
  } catch {
    return false
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t, locale } = await pageLang(params)
  const live = await homeVisitsLive()
  return {
    title: t.kw.homeMetaTitle,
    description: t.kw.homeMetaDescription,
    alternates: { canonical: absoluteUrl("/khushbuwaali/at-home", locale) },
    robots: live ? { index: true, follow: true } : { index: false, follow: false },
  }
}

export default function AtHomeLayout({ children }: { children: React.ReactNode }) {
  return children
}
