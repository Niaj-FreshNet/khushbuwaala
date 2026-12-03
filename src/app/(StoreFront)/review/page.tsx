"use client";

// Review page for one delivered order: the link in the "thank you" message carries the invoice
// and a signed token (?order=&t=), so the customer needs no account. One row per perfume: stars
// and a few words. Each review is shown on the product as a verified buyer.
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import StoreContainer from "@/components/Layout/StoreContainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PlainImage } from "@/components/ui/plain-image";
import { apiFetch } from "@/lib/apiFetch";
import { cn } from "@/lib/utils";

type Item = { productId: string; name: string; image: string; reviewed: number | null };
type OrderInfo = { invoice: string; firstName: string; name: string; delivered: boolean; products: Item[] };
type Draft = { rating: number; comment: string };

const API = `${process.env.NEXT_PUBLIC_API_URL}/messages/review-order`;
const WORDS = ["", "Not for me", "Could be better", "It was okay", "Liked it", "Loved it"];

function Stars({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-amber-50"
        >
          <Star className={cn("h-7 w-7", n <= value ? "fill-amber-400 text-amber-400" : "text-gray-300")} />
        </button>
      ))}
      <span className="ml-1 text-sm text-gray-600">{WORDS[value]}</span>
    </div>
  );
}

function ReviewOrder() {
  const params = useSearchParams();
  const order = params.get("order") || "";
  const token = params.get("t") || "";
  const [info, setInfo] = useState<OrderInfo | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!order || !token) { setError("This review link is not complete. Please open it again from your message."); return; }
    apiFetch(`${API}?order=${encodeURIComponent(order)}&t=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok || !body?.data) throw new Error(body?.message || "This review link does not work any more.");
        setInfo(body.data);
        setName(body.data.name || "");
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong"));
  }, [order, token]);

  const open = info?.products.filter((p) => p.reviewed === null) ?? [];
  const rated = open.filter((p) => (drafts[p.productId]?.rating ?? 0) > 0);
  const set = (id: string, d: Partial<Draft>) => setDrafts((all) => ({ ...all, [id]: { ...(all[id] ?? { rating: 0, comment: "" }), ...d } }));

  const submit = async () => {
    if (!rated.length) { toast.error("Give at least one perfume some stars"); return; }
    setSending(true);
    try {
      const res = await apiFetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order, t: token, name: name.trim(), reviews: rated.map((p) => ({ productId: p.productId, ...drafts[p.productId] })) }),
      }, 15000);
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message || "Could not save your review");
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save your review");
    } finally {
      setSending(false);
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-xl font-bold text-gray-900">Review your order</h1>
        <p className="mt-2 text-sm text-gray-600">{error}</p>
        <Button asChild className="mt-6"><Link href="/">Go to the shop</Link></Button>
      </div>
    );
  }
  if (!info) return <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>;

  if (done || !open.length) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-3 text-xl font-bold text-gray-900">Thank you{info.firstName ? `, ${info.firstName}` : ""}!</h1>
        <p className="mt-2 text-sm text-gray-600">Your review helps other customers choose. We read every one.</p>
        <Button asChild className="mt-6"><Link href="/">Back to the shop</Link></Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl py-8 md:py-12">
      <h1 className="text-2xl font-bold text-gray-900">How did you like your perfumes{info.firstName ? `, ${info.firstName}` : ""}?</h1>
      <p className="mt-1 text-sm text-gray-600">Order #{info.invoice}. Tap the stars; a few words help others choose.</p>
      {!info.delivered ? <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Your order is on its way. You can review it once it has arrived.</p> : null}

      <ul className="mt-6 space-y-4">
        {open.map((p) => {
          const d = drafts[p.productId] ?? { rating: 0, comment: "" };
          return (
            <li key={p.productId} className="rounded-2xl border border-gray-200 bg-white p-4">
              <div className="flex items-center gap-3">
                {p.image ? <PlainImage src={p.image} alt={p.name} className="h-16 w-16 shrink-0 rounded-xl border border-gray-100 object-cover" /> : null}
                <h2 className="text-base font-semibold text-gray-900">{p.name}</h2>
              </div>
              <div className="mt-3"><Stars value={d.rating} onChange={(n) => set(p.productId, { rating: n })} label={`Stars for ${p.name}`} /></div>
              {d.rating ? (
                <Textarea
                  value={d.comment}
                  onChange={(e) => set(p.productId, { comment: e.target.value })}
                  rows={3}
                  maxLength={2000}
                  placeholder="How does it smell, how long does it last? (optional)"
                  className="mt-3 text-base md:text-sm"
                  aria-label={`Your words about ${p.name}`}
                />
              ) : null}
            </li>
          );
        })}
      </ul>

      <label className="mt-6 block">
        <span className="text-sm font-semibold text-gray-800">Your name as shown with the review</span>
        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="mt-1 h-11 text-base md:text-sm" />
      </label>

      <Button type="button" onClick={submit} disabled={sending || !rated.length || !info.delivered} className="mt-5 h-12 w-full text-base">
        {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : `Send ${rated.length > 1 ? `${rated.length} reviews` : "review"}`}
      </Button>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <StoreContainer>
      <Suspense fallback={<div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>}>
        <ReviewOrder />
      </Suspense>
    </StoreContainer>
  );
}
