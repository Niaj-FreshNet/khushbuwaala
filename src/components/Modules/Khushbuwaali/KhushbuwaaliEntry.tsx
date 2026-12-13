"use client";

// The way into Khushbuwaala AI from a product page: one quiet link, and "Try at home" when home visits are
// open. Shows nothing while the services are closed for this visitor (not live and no preview key).
import { useEffect, useState } from "react";
import Link, { useT } from "@/i18n/client";
import { loadConfig, toggleTry, type KwConfig } from "@/lib/khushbuwaali";
import { rememberStart } from "@/lib/scentGuide";
import { useInTryList } from "./PickCardView";

const link = "inline-flex min-h-11 items-center text-left text-sm font-semibold text-emerald-800 underline underline-offset-4 decoration-emerald-200 hover:decoration-emerald-700";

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
    <>
      <Link href="/ai" onClick={() => rememberStart({ product })} className={link}>
        {t.entryAsk}
      </Link>
      {config.homeVisit && (
        <button type="button" onClick={() => toggleTry(product)} aria-pressed={inList} className={link}>
          {inList ? t.inTryList : t.entryTry}
        </button>
      )}
      {inList && config.homeVisit && (
        <Link href="/try-at-home" className={link}>
          {t.homeCtaButton}
        </Link>
      )}
    </>
  );
}
