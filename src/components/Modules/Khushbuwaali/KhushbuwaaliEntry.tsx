"use client";

// The way into Khushbuwaali from a product page: "Not sure? Ask Khushbuwaali" and, when home visits are
// open, "Try at home" (adds this product to the try list). Shows nothing while the services are closed
// for this visitor (not live and no preview key), so it can sit on every product page safely.
import { useEffect, useState } from "react";
import Link, { useT } from "@/i18n/client";
import { Check, Home, Sparkles } from "lucide-react";
import { loadConfig, toggleTry, type KwConfig } from "@/lib/khushbuwaali";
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
  return (
    <div className="mb-2.5 flex flex-wrap gap-2">
      <Link
        href="/khushbuwaali"
        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-[13px] font-semibold text-emerald-900"
      >
        <Sparkles className="h-4 w-4 shrink-0" /> <span className="truncate">{t.entryAsk}</span>
      </Link>
      {config.homeVisit && (
        <button
          type="button"
          onClick={() => toggleTry({ slug, name })}
          aria-pressed={inList}
          className={`min-h-0! inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-[13px] font-semibold ${
            inList ? "border-emerald-700 bg-emerald-700 text-white" : "border-stone-300 bg-white text-stone-800"
          }`}
        >
          {inList ? <Check className="h-4 w-4" /> : <Home className="h-4 w-4" />} {inList ? t.inTryList : t.entryTry}
        </button>
      )}
      {inList && config.homeVisit && (
        <Link href="/khushbuwaali/at-home" className="inline-flex h-10 items-center px-1 text-[13px] font-semibold text-emerald-800 underline underline-offset-2">
          {t.homeCtaButton}
        </Link>
      )}
    </div>
  );
}
