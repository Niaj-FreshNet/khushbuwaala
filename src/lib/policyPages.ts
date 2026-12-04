// Policy pages (shipping, exchange, refund, privacy, terms): the Super Admin edits their text in the
// admin panel; the shop reads it here. If the API cannot be reached the built-in text is shown, so
// the page is never empty. A saved change shows within about 2 minutes (page cache).
import { apiFetch } from "@/lib/apiFetch"
import type { Locale } from "@/i18n/config"
import { POLICY_DEFAULTS, type PolicyContent, type PolicySlug } from "@/lib/policyPages.defaults"

export type PolicyPageData = {
  /** language of the text shown (a Bangla page shows English until a Bangla version is saved) */
  lang: Locale
  /** a Bangla version of its own exists (then both addresses are listed for Google) */
  translated: boolean
  content: PolicyContent
}

/** How each page is laid out (kept as it was before the text became editable). */
export const POLICY_LAYOUT: Record<PolicySlug, "card" | "plain"> = {
  "shipping-policy": "plain",
  "exchange-policy": "card",
  "refund-policy": "card",
  "privacy-policy": "card",
  "terms-conditions": "card",
}

export const POLICY_REVALIDATE = 120

const isContent = (v: unknown): v is PolicyContent => {
  if (!v || typeof v !== "object") return false
  const c = v as Record<string, unknown>
  return ["title", "seoTitle", "seoDescription", "badge", "lastUpdated", "body"].every((k) => typeof c[k] === "string") && !!c.body
}

export async function getPolicyPage(slug: PolicySlug, locale: Locale): Promise<PolicyPageData> {
  try {
    const res = await apiFetch(
      `${process.env.NEXT_PUBLIC_API_URL}/storefront/policy-pages/${slug}?lang=${locale}`,
      { next: { revalidate: POLICY_REVALIDATE, tags: [`policy-${slug}`] } },
      5000,
    )
    if (!res.ok) throw new Error(String(res.status))
    const body = (await res.json()) as { data?: { lang?: unknown; translated?: unknown; content?: unknown } }
    const d = body.data
    if (!d || !isContent(d.content)) throw new Error("bad answer")
    return { lang: d.lang === "bn" ? "bn" : "en", translated: d.translated === true, content: d.content }
  } catch {
    return { lang: "en", translated: false, content: POLICY_DEFAULTS[slug] }
  }
}

/** "2025-11-02" → "November 02, 2025" (English) or "০২ নভেম্বর ২০২৫"-style Bangla month with English digits. */
export const formatPolicyDate = (ymd: string, lang: Locale): string => {
  const d = new Date(`${ymd}T00:00:00Z`)
  if (Number.isNaN(d.getTime())) return ymd
  return d.toLocaleDateString(lang === "bn" ? "bn-BD-u-nu-latn" : "en-US", { year: "numeric", month: "long", day: "2-digit", timeZone: "UTC" })
}
