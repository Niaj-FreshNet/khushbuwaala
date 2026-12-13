"use client";

// Doors to the scent guide outside the product page. Each draws nothing while the guide is closed.
import { useState } from "react";
import Link, { useLocaleRouter, useT } from "@/i18n/client";
import { SendHorizonal, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { rememberStart, useGuideOpen, type GuideStart } from "@/lib/scentGuide";

/** Home page: ask right there. `open` comes from the server, so the section is in the page from the start. */
export function HomeGuide({ open }: { open: boolean }) {
  const t = useT().kw;
  const router = useLocaleRouter();
  const here = useGuideOpen(!open); // a preview key on this device
  const [text, setText] = useState("");
  if (!open && !here) return null;
  const go = (start: GuideStart) => {
    rememberStart(start);
    router.push("/scent-guide");
  };
  return (
    <section aria-labelledby="home-guide-heading" className="mx-auto mb-8 w-full max-w-7xl px-3 sm:mb-10 sm:px-4 lg:mb-12 lg:px-6 2xl:max-w-384 2xl:px-8 3xl:max-w-[1800px]">
      <div className="grid gap-5 rounded-2xl bg-emerald-800 bg-linear-to-br from-emerald-900 to-emerald-700 px-4 py-6 text-white sm:px-8 sm:py-9 lg:grid-cols-2 lg:items-center lg:gap-10">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald-100">
            <Sparkles className="h-4 w-4" /> {t.homeBadge}
          </p>
          <h2 id="home-guide-heading" className="mt-1.5 text-xl font-bold leading-tight sm:text-2xl md:text-[28px]">
            {t.homeTitle2}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-emerald-50 md:text-base">{t.homeText2}</p>
          <Link
            href="/scent-guide"
            onClick={() => rememberStart({ quiz: true })}
            className="mt-4 hidden h-11 items-center rounded-xl border border-white/60 px-5 text-sm font-semibold text-white hover:bg-white/10 lg:inline-flex"
          >
            {t.startQuiz}
          </Link>
        </div>
        <div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              go(text.trim() ? { ask: text.trim() } : {});
            }}
            className="flex gap-2"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 800))}
              placeholder={t.askPlaceholder}
              aria-label={t.askPlaceholder}
              enterKeyHint="send"
              autoComplete="off"
              className="h-12 min-w-0 flex-1 rounded-xl border border-white bg-white px-4 text-base text-gray-900 outline-none placeholder:text-gray-500"
            />
            <button type="submit" aria-label={t.send} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-800">
              <SendHorizonal className="h-5 w-5" />
            </button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {t.suggestions.split("|").map((q) => (
              <button key={q} type="button" onClick={() => go({ ask: q })} className="min-h-11 rounded-xl border border-white/40 px-3 py-2 text-left text-[13px] font-medium text-white hover:bg-white/10">
                {q}
              </button>
            ))}
          </div>
          <Link
            href="/scent-guide"
            onClick={() => rememberStart({ quiz: true })}
            className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-xl border border-white/60 px-5 text-sm font-semibold text-white hover:bg-white/10 lg:hidden"
          >
            {t.startQuiz}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** A small card with one button: after an empty search, or on the thank-you page. */
export function GuideCard({ kind, className = "" }: { kind: "empty" | "thanks"; className?: string }) {
  const t = useT().kw;
  const open = useGuideOpen();
  if (!open) return null;
  const thanks = kind === "thanks";
  return (
    <div className={`rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-left ${className}`}>
      <p className="text-sm font-bold text-emerald-900">{thanks ? t.thanksTitle : t.emptyTitle}</p>
      <p className="mt-1 text-sm leading-relaxed text-emerald-900">{thanks ? t.thanksText : t.emptyText}</p>
      <Button asChild className="mt-3 h-11">
        <Link href="/scent-guide" onClick={() => rememberStart(thanks ? { ask: t.thanksAsk } : {})}>
          <Sparkles /> {t.emptyButton}
        </Link>
      </Button>
    </div>
  );
}

/** The guide in the desktop menu. */
export function NavGuideLink({ className }: { className?: string }) {
  const t = useT().drawer;
  const open = useGuideOpen();
  if (!open) return null;
  return (
    <li>
      <Link href="/scent-guide" className={className}>
        <span className="inline-flex items-center gap-1 text-emerald-700">
          <Sparkles className="h-3.5 w-3.5" /> {t.guide}
        </span>
      </Link>
    </li>
  );
}
