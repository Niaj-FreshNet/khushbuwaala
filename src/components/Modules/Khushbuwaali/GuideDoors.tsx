"use client";

// Doors to Khushbuwaala AI outside the product page. Each draws nothing while it is closed.
import Link, { usePlainPathname, useT } from "@/i18n/client";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { rememberStart, useGuideOpen } from "@/lib/scentGuide";

/** One line and a button: after an empty search, in an empty cart or wishlist, on the thank-you page, in the account. */
export function GuideCard({ kind, className = "" }: { kind: "empty" | "thanks" | "account"; className?: string }) {
  const t = useT().kw;
  const open = useGuideOpen();
  if (!open) return null;
  const [words, ask] = kind === "thanks" ? [t.thanksText, t.thanksAsk] : kind === "account" ? [t.accountText, t.accountAsk] : [t.emptyText, undefined];
  return (
    <div className={`flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-left sm:flex-row sm:items-center sm:justify-between ${className}`}>
      <p className="text-sm leading-relaxed text-gray-700">{words}</p>
      <Button asChild variant="outline" className="h-11 border-emerald-700 text-emerald-800">
        <Link href="/ai" onClick={() => rememberStart(ask ? { ask } : {})}>{t.emptyButton}</Link>
      </Button>
    </div>
  );
}

/** Pages with their own bar at the bottom, or where nothing should draw the shopper away. */
const NO_FLOAT = ["/product/", "/cart", "/checkout", "/login", "/sign-up", "/verify-email", "/auth"];

/** A button that stays at the bottom right on computers (phones have it on their bottom bar). */
export function GuideFloat({ open }: { open: boolean }) {
  const t = useT().kw;
  const path = usePlainPathname();
  const here = useGuideOpen(!open);
  if ((!open && !here) || NO_FLOAT.some((p) => path.startsWith(p))) return null;
  return (
    <Link
      href="/ai"
      className="fixed bottom-6 right-6 z-40 hidden h-12 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-emerald-800 lg:inline-flex"
    >
      <MessageCircle className="h-5 w-5" /> {t.floatLabel}
    </Link>
  );
}

/** Khushbuwaala AI in the desktop menu. */
export function NavGuideLink({ known = false, className }: { known?: boolean; className?: string }) {
  const t = useT().drawer;
  const here = useGuideOpen(!known);
  if (!known && !here) return null;
  return (
    <li>
      <Link href="/ai" className={className}>{t.guide}</Link>
    </li>
  );
}
