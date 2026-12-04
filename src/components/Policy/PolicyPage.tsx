// A policy page (shipping, exchange, refund, privacy, terms) drawn from its page text.
// The text is turned into React elements piece by piece; nothing from it is ever inserted as HTML.
import type { ReactNode } from "react"
import Link from "@/i18n/client"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { parsePolicyText, type Block, type Inline } from "@/lib/policyText"
import { formatPolicyDate, POLICY_LAYOUT, type PolicyPageData } from "@/lib/policyPages"
import type { PolicySlug } from "@/lib/policyPages.defaults"

const inline = (parts: Inline[]): ReactNode[] =>
  parts.map((p, i) => {
    if (p.t === "br") return <br key={i} />
    if (p.t === "b") return <strong key={i}>{p.v}</strong>
    if (p.t === "a") {
      if (p.href.startsWith("/")) return <Link key={i} href={p.href}>{p.v}</Link>
      const external = p.href.startsWith("https://")
      return (
        <a key={i} href={p.href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {p.v}
        </a>
      )
    }
    return p.v
  })

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "h2":
      return <h2>{inline(block.text)}</h2>
    case "h3":
      return <h3>{inline(block.text)}</h3>
    case "p":
      return <p>{inline(block.text)}</p>
    case "ul":
      return <ul>{block.items.map((it, i) => <li key={i}>{inline(it)}</li>)}</ul>
    case "ol":
      return <ol>{block.items.map((it, i) => <li key={i}>{inline(it)}</li>)}</ol>
    case "note":
      return <p className="kw-policy-note">{inline(block.text)}</p>
    case "warn":
      return (
        <div className="kw-policy-warn">
          <p>{inline(block.text)}</p>
        </div>
      )
    case "important":
      return <p className="kw-policy-important">{inline(block.text)}</p>
    case "small":
      return <p className="kw-policy-small">{inline(block.text)}</p>
    case "hr":
      return <hr className="kw-policy-hr" />
    case "cards":
      return (
        <div className="kw-policy-cards">
          {block.rows.map((row, i) => (
            <div key={i} className="kw-policy-card">
              {row.map((cell, j) => (
                <p key={j} className={j === 0 ? "kw-policy-card-name" : j === 1 ? "kw-policy-card-big" : "kw-policy-card-small"}>
                  {inline(cell)}
                </p>
              ))}
            </div>
          ))}
        </div>
      )
  }
}

export function PolicyBody({ body, plain = false }: { body: string; plain?: boolean }) {
  return (
    <div className={plain ? "kw-prose kw-policy-plain" : "kw-prose"}>
      {parsePolicyText(body).map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  )
}

export default function PolicyPage({ slug, page }: { slug: PolicySlug; page: PolicyPageData }) {
  const { content, lang } = page
  const updated = content.lastUpdated
    ? `${lang === "bn" ? "সর্বশেষ হালনাগাদ" : "Last updated"}: ${formatPolicyDate(content.lastUpdated, lang)}`
    : null

  if (POLICY_LAYOUT[slug] === "plain") {
    return (
      <div className="bg-gray-50 py-8 sm:py-12" lang={lang}>
        <div className="mx-auto w-full max-w-3xl px-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{content.title}</h1>
            {content.badge ? <Badge variant="secondary" className="mt-2">{content.badge}</Badge> : null}
            {updated ? <p className="mt-2 text-sm text-gray-500">{updated}</p> : null}
            <div className="mt-3">
              <PolicyBody body={content.body} plain />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gray-50 py-8 sm:py-12" lang={lang}>
      <div className="container mx-auto max-w-4xl px-4">
        <Card className="border-gray-100 shadow-sm">
          <CardHeader className="text-center">
            <CardTitle role="heading" aria-level={1} className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              {content.title}
            </CardTitle>
            {content.badge ? <Badge variant="secondary" className="mt-2">{content.badge}</Badge> : null}
            {updated ? <p className="mt-2 text-sm text-gray-500">{updated}</p> : null}
          </CardHeader>
          <CardContent>
            <PolicyBody body={content.body} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
