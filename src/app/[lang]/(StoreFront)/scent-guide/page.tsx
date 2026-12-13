import KhushbuwaaliGuide from "@/components/Modules/Khushbuwaali/KhushbuwaaliGuide"
import { pageLang } from "@/i18n/server"

// The talk itself runs in the browser; the text under it is ready-made HTML, so visitors and search
// engines can read what the guide is before anything is asked.
export default async function ScentGuidePage({ params }: { params: Promise<{ lang: string }> }) {
  const { t } = await pageLang(params)
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.kw.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }
  return (
    <KhushbuwaaliGuide>
      <section className="mt-10">
        <h2 className="text-lg font-bold text-gray-900 sm:text-xl">{t.kw.howTitle}</h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {t.kw.howSteps.split("|").map((step, i) => (
            <li key={step} className="rounded-2xl border border-gray-200 p-4 text-sm leading-relaxed text-gray-700">
              <span aria-hidden className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-[13px] font-bold text-emerald-800">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </section>
      <section className="mt-8">
        <h2 className="text-lg font-bold text-gray-900 sm:text-xl">{t.kw.faqTitle}</h2>
        <dl className="mt-2 divide-y divide-gray-200">
          {t.kw.faq.map((f) => (
            <div key={f.q} className="py-3">
              <dt className="text-[15px] font-semibold text-gray-900">{f.q}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-gray-700">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
    </KhushbuwaaliGuide>
  )
}
