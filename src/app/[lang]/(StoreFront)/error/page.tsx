"use client";

// Where the payment gateway sends a customer whose payment was not confirmed on the spot.
// Before 2026-12-03 every such return said "Payment unsuccessful, try again", even when the money
// had gone through and only the confirmation was late; customers who had paid were left worried
// (and some could pay twice). Now the page asks the shop's server what really happened and keeps
// asking for a few minutes, and only offers to pay again when the payment truly failed.
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation"
import { useLocaleRouter as useRouter } from "@/i18n/client"
import Link, { useT } from "@/i18n/client"
import { fill } from "@/i18n/format"
import { AlertTriangle, CheckCircle2, Clock, Loader2, PhoneCall, RotateCcw, Search, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import StoreContainer from "@/components/Layout/StoreContainer";
import { useCreateDgepayPaymentMutation } from "@/redux/store/api/payment/paymentApi";
import { forgetPendingPayment, readPendingPayment, useOrderPaymentStatus, type PendingPayment } from "@/lib/paymentStatus";
import { apiErrorMessage } from "@/lib/apiError";
import { toast } from "sonner";

const SHOP_PHONE = "01777-152588";
const SHOP_TEL = "tel:+8801777152588";

const taka = (n: number) => "৳" + Math.round(Number(n) || 0).toLocaleString("en-US");

function PaymentReturn() {
  const params = useSearchParams();
  const router = useRouter();
  const k = useT().payReturn;
  const code = (params.get("message") || "payment_failed").toLowerCase();

  // The order: from the gateway's return address, or from what checkout kept on this device.
  const [pending, setPending] = useState<PendingPayment | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setPending(readPendingPayment());
    setMounted(true);
    window.scrollTo(0, 0);
  }, []);
  const orderId = params.get("order") || pending?.orderId || null;

  const { status, loaded } = useOrderPaymentStatus(orderId, mounted);
  const [createPayment, { isLoading: retrying }] = useCreateDgepayPaymentMutation();

  // Paid after all: go to the confirmation page.
  useEffect(() => {
    if (status?.isPaid && orderId) {
      forgetPendingPayment();
      router.replace(`/thank-you?order=${encodeURIComponent(orderId)}&paid=1`);
    }
  }, [status?.isPaid, orderId, router]);

  const view = useMemo(() => {
    if (!mounted || (orderId && !loaded)) return "loading" as const;
    if (status?.isPaid) return "paid" as const;
    if (code === "canceled" || code === "cancelled") return "canceled" as const;
    if (status?.paymentState === "failed" || code === "payment_failed") return "failed" as const;
    if (status) return "checking" as const; // the gateway has not given a final answer yet
    return "unknown" as const;
  }, [mounted, orderId, loaded, status, code]);

  const payAgain = async () => {
    if (!pending?.orderId || !pending.payToken) return;
    try {
      const res = await createPayment({ orderId: pending.orderId, payToken: pending.payToken }).unwrap();
      window.location.href = res.paymentUrl;
    } catch (err) {
      toast.error(apiErrorMessage(err, k.openFailed));
    }
  };

  const invoice = status?.invoice || pending?.invoice || null;
  const amount = status?.amount ?? pending?.amount;
  const canPayAgain = Boolean(pending?.payToken && pending.orderId === (status?.orderId ?? pending.orderId) && !status?.isPaid && !status?.canceled);

  const tone =
    view === "failed" || view === "canceled"
      ? { ring: "bg-rose-50 border-rose-100 text-rose-600", Icon: AlertTriangle }
      : view === "paid"
        ? { ring: "bg-emerald-50 border-emerald-100 text-emerald-600", Icon: CheckCircle2 }
        : view === "loading"
          ? { ring: "bg-stone-50 border-stone-200 text-stone-500", Icon: Loader2 }
          : { ring: "bg-amber-50 border-amber-100 text-amber-600", Icon: Clock };

  const title = k.titles[view];
  const text = k.texts[view];

  return (
    <div className="bg-[#FBFBFA] min-h-[75vh] py-10 sm:py-16">
      <div className="container mx-auto px-4 max-w-xl">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm text-center">
          <div className={`mx-auto h-16 w-16 rounded-full border flex items-center justify-center mb-4 ${tone.ring}`}>
            <tone.Icon className={`h-8 w-8 ${view === "loading" || view === "checking" ? "animate-spin [animation-duration:2.5s]" : ""}`} />
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">{title}</h1>
          {(invoice || amount) && (
            <p className="mt-2 text-sm text-gray-700">
              {invoice ? <>{k.order} <strong>#{invoice}</strong></> : null}
              {invoice && amount ? " · " : null}
              {amount ? taka(amount) : null}
            </p>
          )}
          <p className="text-sm text-gray-600 mt-3 leading-relaxed max-w-md mx-auto">{text}</p>

          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            {(view === "failed" || view === "canceled") && canPayAgain ? (
              <Button onClick={payAgain} disabled={retrying} className="flex-1 h-12 font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl">
                {retrying ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RotateCcw className="h-4 w-4 mr-2" />}
                {k.tryAgain}
              </Button>
            ) : null}
            {invoice ? (
              <Button asChild variant="outline" className="flex-1 h-11 font-semibold border-gray-200 rounded-xl">
                <Link href={`/track-order?query=${encodeURIComponent(invoice)}`}>
                  <Search className="h-4 w-4 mr-2 text-gray-500" /> {k.seeOrder}
                </Link>
              </Button>
            ) : (
              <Button asChild variant="outline" className="flex-1 h-11 font-semibold border-gray-200 rounded-xl">
                <Link href="/track-order">
                  <Search className="h-4 w-4 mr-2 text-gray-500" /> {k.findOrder}
                </Link>
              </Button>
            )}
            <Button asChild variant="outline" className="flex-1 h-11 font-semibold border-gray-200 rounded-xl">
              <a href={SHOP_TEL}>
                <PhoneCall className="h-4 w-4 mr-2 text-gray-500" /> {fill(k.call, { phone: SHOP_PHONE })}
              </a>
            </Button>
          </div>

          <Link href="/shop" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline">
            <ShoppingBag className="h-4 w-4" /> {k.backShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentReturnPage() {
  return (
    <StoreContainer>
      <Suspense
        fallback={
          <div className="min-h-[75vh] flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-green-600 border-t-transparent" />
          </div>
        }
      >
        <PaymentReturn />
      </Suspense>
    </StoreContainer>
  );
}
