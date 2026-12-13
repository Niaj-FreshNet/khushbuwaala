import { ChevronDown } from "lucide-react"
import KhushbuwaaliGuide from "@/components/Modules/Khushbuwaali/KhushbuwaaliGuide"
import { pageLang } from "@/i18n/server"

// The talk runs in the browser. The questions and answers under the first screen are ready-made HTML, so
// visitors and search engines can read what Khushbuwaala AI is and what it remembers.
export default async function AiPage({ params }: { params: Promise<{ lang: string }> }) {
  const { t } = await pageLang(params)
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.kw.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }
  return (
    <KhushbuwaaliGuide>
      <details className="group mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900 [&::-webkit-details-marker]:hidden">
          {t.kw.faqTitle} <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <dl className="space-y-4 pb-4 pt-2">
          {t.kw.faq.map((f) => (
            <div key={f.q}>
              <dt className="text-sm font-semibold text-gray-900">{f.q}</dt>
              <dd className="mt-0.5 text-sm leading-relaxed text-gray-600">{f.a}</dd>
            </div>
          ))}
        </dl>
      </details>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
    </KhushbuwaaliGuide>
  )
}
