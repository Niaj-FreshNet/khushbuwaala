"use client";

// Doors to the scent guide outside the product page. Each draws nothing while the guide is closed.
import { useEffect, useState } from "react";
import Link, { useLocaleRouter, usePlainPathname, useT } from "@/i18n/client";
import { SendHorizonal, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasTalked, rememberStart, useGuideOpen, type GuideStart } from "@/lib/scentGuide";

/** Home page: ask right there. `open` comes from the server, so the section is in the page from the start. */
export function HomeGuide({ open }: { open: boolean }) {
  const t = useT().kw;
  const router = useLocaleRouter();
  const here = useGuideOpen(!open); // a preview key on this device
  const [text, setText] = useState("");
  const [back, setBack] = useState(false);
  useEffect(() => setBack(hasTalked()), []);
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
            {back && (
              <button type="button" onClick={() => go({})} className="min-h-11 rounded-xl bg-white px-3 py-2 text-left text-[13px] font-semibold text-emerald-900 hover:bg-emerald-50">
                {t.continueTalk}
              </button>
            )}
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

/** A small card with one button: after an empty search, in an empty cart or wishlist, on the thank-you page, in the account. */
export function GuideCard({ kind, className = "" }: { kind: "empty" | "thanks" | "account"; className?: string }) {
  const t = useT().kw;
  const open = useGuideOpen();
  if (!open) return null;
  const [title, words, ask] = kind === "thanks" ? [t.thanksTitle, t.thanksText, t.thanksAsk] : kind === "account" ? [t.accountTitle, t.accountText, t.accountAsk] : [t.emptyTitle, t.emptyText, undefined];
  return (
    <div className={`rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-left ${className}`}>
      <p className="text-sm font-bold text-emerald-900">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-emerald-900">{words}</p>
      <Button asChild className="mt-3 h-11">
        <Link href="/scent-guide" onClick={() => rememberStart(ask ? { ask } : {})}>
          <Sparkles /> {t.emptyButton}
        </Link>
      </Button>
    </div>
  );
}

/** Pages with their own bar at the bottom, or where nothing should draw the shopper away. */
const NO_FLOAT = ["/scent-guide", "/product/", "/cart", "/checkout", "/login", "/sign-up", "/verify-email", "/auth"];

/** A button that stays at the bottom right on computers (phones have the guide on their bottom bar). */
export function GuideFloat({ open }: { open: boolean }) {
  const t = useT().kw;
  const path = usePlainPathname();
  const here = useGuideOpen(!open);
  if ((!open && !here) || NO_FLOAT.some((p) => path.startsWith(p))) return null;
  return (
    <Link
      href="/scent-guide"
      className="fixed bottom-6 right-6 z-40 hidden h-12 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white shadow-lg hover:bg-emerald-800 lg:inline-flex"
    >
      <Sparkles className="h-5 w-5" /> {t.floatLabel}
      <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold leading-none text-emerald-800">{t.newTag}</span>
    </Link>
  );
}

/** The guide in the desktop menu. */
export function NavGuideLink({ known = false, className }: { known?: boolean; className?: string }) {
  const t = useT().drawer;
  const here = useGuideOpen(!known);
  if (!known && !here) return null;
  return (
    <li>
      <Link href="/scent-guide" className={className}>
        <span className="inline-flex items-center gap-1 text-emerald-700">
          <Sparkles className="h-3.5 w-3.5" /> {t.guide}
          <span className="hidden rounded-md bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white 2xl:inline">{t.badgeGuide}</span>
        </span>
      </Link>
    </li>
  );
}
