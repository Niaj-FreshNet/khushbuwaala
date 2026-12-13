"use client";

// The way into the scent guide from a product page: the questions people have at that moment, one tap each,
// and "Try at home" when home visits are open. Shows nothing while the services are closed for this
// visitor (not live and no preview key), so it can sit on every product page safely.
import { useEffect, useState } from "react";
import Link, { useT } from "@/i18n/client";
import { fill } from "@/i18n/format";
import { Check, ChevronRight, Home, Sparkles } from "lucide-react";
import { loadConfig, toggleTry, type KwConfig } from "@/lib/khushbuwaali";
import { rememberStart } from "@/lib/scentGuide";
import { useInTryList } from "./PickCardView";

export default function KhushbuwaaliEntry({ slug, name }: { slug: string; name: string }) {
  const t = useT().kw;
  const [config, setConfig] = useState<KwConfig | null>(null);
  const [inList] = useInTryList(slug);

  useEffect(() => {
    let stop = false;
    loadConfig().then((c) => !stop && setConfig(c));
    return () => {
      stop = true;
    };
  }, []);

  if (!config || !config.open) return null;
  const product = { slug, name };
  return (
    <div className="mb-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
      <Link href="/scent-guide" onClick={() => rememberStart({ product })} className="flex min-h-11 items-center gap-2.5 text-emerald-900">
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
          <Sparkles className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold leading-tight">{t.entryAsk}</span>
          <span className="block text-xs text-emerald-800">{t.emptyButton}</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0" />
      </Link>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {t.productAsks.split("|").slice(0, 3).map((q) => (
          <Link
            key={q}
            href="/scent-guide"
            onClick={() => rememberStart({ product, ask: fill(t.productAsk, { name, q }) })}
            className="inline-flex h-10 items-center rounded-lg border border-emerald-200 bg-white px-3 text-[13px] font-medium text-emerald-900 hover:border-emerald-700"
          >
            {q}
          </Link>
        ))}
        {config.homeVisit && (
          <button
            type="button"
            onClick={() => toggleTry(product)}
            aria-pressed={inList}
            className={`min-h-0! inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium ${
              inList ? "border-emerald-700 bg-emerald-700 text-white" : "border-gray-300 bg-white text-gray-800"
            }`}
          >
            {inList ? <Check className="h-4 w-4" /> : <Home className="h-4 w-4" />} {inList ? t.inTryList : t.entryTry}
          </button>
        )}
        {inList && config.homeVisit && (
          <Link href="/try-at-home" className="inline-flex h-10 items-center px-1 text-[13px] font-semibold text-emerald-800 underline underline-offset-2">
            {t.homeCtaButton}
          </Link>
        )}
      </div>
    </div>
  );
}
