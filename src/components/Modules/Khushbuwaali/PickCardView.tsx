"use client";

// A product the scent guide suggests: picture, price from, why it fits, and three ways on: the product page
// (to buy), the home-visit try list, and WhatsApp.
import { useEffect, useState } from "react";
import Image from "next/image";
import Link, { useLocale, useT } from "@/i18n/client";
import { fill } from "@/i18n/format";
import { localizePath } from "@/i18n/config";
import { siteConfig } from "@/config/site";
import { Check, Home, MessageCircle } from "lucide-react";
import { PreOrderLine } from "@/components/ReusableUI/PreOrder";
import { readTryList, toggleTry, type PickCard } from "@/lib/khushbuwaali";

/** Whether a product is on the try list, kept in step across cards and pages. */
export function useInTryList(slug: string): [boolean, string[]] {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    const read = () => setList(readTryList().map((x) => x.slug));
    read();
    window.addEventListener("kw-try-list", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("kw-try-list", read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return [list.includes(slug), list];
}

export function PickCardView({ p, homeVisit, showReasons, compact }: { p: PickCard; homeVisit: boolean; showReasons?: boolean; compact?: boolean }) {
  const t = useT().kw;
  const locale = useLocale();
  const [inList] = useInTryList(p.slug);
  const name = locale === "bn" && p.nameBn ? p.nameBn : p.name;
  const url = `${siteConfig.url}${localizePath(`/product/${p.slug}`, locale)}`;
  const wa = `https://wa.me/${siteConfig.contact.whatsapp}?text=${encodeURIComponent(fill(t.whatsappText, { name: p.name, url }))}`;
  const reasons = showReasons ? p.reasons.map((r) => (locale === "bn" ? r.bn : r.en)) : [];

  return (
    <div className={`flex overflow-hidden rounded-2xl border border-stone-200 bg-white ${compact ? "flex-row" : "flex-row sm:flex-col"}`}>
      <Link href={`/product/${p.slug}`} className={`relative ml-3 mt-3 shrink-0 self-start overflow-hidden rounded-xl bg-stone-100 ${compact ? "h-20 w-20" : "h-28 w-28 sm:m-0 sm:aspect-square sm:h-auto sm:w-full sm:rounded-none"}`}>
        {p.image && <Image src={p.image} alt={p.name} fill sizes="(max-width: 640px) 112px, 240px" className="object-cover" />}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col p-3">
        <Link href={`/product/${p.slug}`} className="line-clamp-2 text-[15px] font-semibold leading-snug text-stone-900">
          {name}
        </Link>
        {p.inspiredBy && <p className="mt-0.5 line-clamp-1 text-[12px] text-stone-500">{fill(t.inspiredBy, { name: p.inspiredBy })}</p>}
        <p className="mt-1 text-[13px] text-stone-700">
          <span className="font-semibold text-emerald-800">{fill(t.from, { n: p.minPrice })}</span>
          <span className="text-stone-400"> · </span>
          {locale === "bn" ? p.family.bn : p.family.en}
          {p.accords.length > 0 && <span className="text-stone-500">, {p.accords.slice(0, 2).map((a) => (locale === "bn" ? a.bn : a.en)).join(", ")}</span>}
        </p>
        <PreOrderLine show={p.isPreOrder} className="mt-1.5" />
        {reasons.length > 0 && (
          <ul className="mt-2 space-y-0.5 text-[12px] text-stone-600">
            {reasons.slice(0, 3).map((r) => (
              <li key={r} className="flex gap-1">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-700" /> {r}
              </li>
            ))}
          </ul>
        )}
        {!p.verified && <p className="mt-1.5 text-[11px] font-medium text-amber-700">{t.unverified}</p>}
        <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
          <Link href={`/product/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-emerald-700 px-3.5 text-[13px] font-semibold text-white">
            {t.view}
          </Link>
          {homeVisit && (
            <button
              type="button"
              onClick={() => toggleTry({ slug: p.slug, name: p.name })}
              aria-pressed={inList}
              className={`min-h-0! inline-flex h-9 items-center gap-1 rounded-full border px-3 text-[13px] font-semibold ${
                inList ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-stone-300 text-stone-700"
              }`}
            >
              {inList ? <Check className="h-3.5 w-3.5" /> : <Home className="h-3.5 w-3.5" />} {inList ? t.inTryList : t.tryHome}
            </button>
          )}
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.whatsapp}
            title={t.whatsapp}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-300 text-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}

/** "Smell them before you buy": shown under the picks when home visits are open. */
export function HomeVisitCta() {
  const t = useT().kw;
  const [, list] = useInTryList("");
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-amber-50 p-4 sm:flex-row sm:items-center">
      <div className="flex-1">
        <p className="font-semibold text-stone-900">🏠 {t.homeCtaTitle}</p>
        <p className="mt-0.5 text-sm text-stone-700">{t.homeCtaText}</p>
      </div>
      <Link href="/try-at-home" className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-stone-900 px-5 text-sm font-semibold text-white">
        {t.homeCtaButton}
        {list.length > 0 && <span className="ml-2 rounded-full bg-white/20 px-2 text-[12px]">{list.length}</span>}
      </Link>
    </div>
  );
}
