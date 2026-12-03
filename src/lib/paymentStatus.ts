"use client";

// Is an order paid? Asked from the shop's server (which asks DGePay), never guessed from the page
// address. While the answer is "checking" it asks again every few seconds for a few minutes, so a
// customer coming back from the payment page sees "Payment received" as soon as it is confirmed.
import { useEffect, useState } from "react";

export type PaymentState = "paid" | "checking" | "failed" | "none";
export type OrderPaymentStatus = {
  orderId: string;
  invoice: string | null;
  amount: number;
  isPaid: boolean;
  onlinePayment: boolean;
  paymentState: PaymentState;
  canceled: boolean;
};

export async function fetchOrderPaymentStatus(orderId: string): Promise<OrderPaymentStatus | null> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/checkout/dgepay/order-status/${encodeURIComponent(orderId)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.data ?? null;
  } catch {
    return null;
  }
}

const POLL_MS = 6000;
const POLL_FOR_MS = 4 * 60 * 1000;

export function useOrderPaymentStatus(orderId: string | null | undefined, enabled = true) {
  const [status, setStatus] = useState<OrderPaymentStatus | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!orderId || !enabled || !/^[a-f0-9]{24}$/i.test(orderId)) {
      setLoaded(true);
      return;
    }
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    const ask = async () => {
      const next = await fetchOrderPaymentStatus(orderId);
      if (stopped) return;
      if (next) setStatus(next);
      setLoaded(true);
      if (next?.paymentState === "checking" && Date.now() - started < POLL_FOR_MS) timer = setTimeout(ask, POLL_MS);
    };
    void ask();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [orderId, enabled]);

  return { status, loaded };
}

// What the checkout keeps on this device while the customer is on the payment page, so the
// return page can show the right order (and offer to try again) even if DGePay sends nothing back.
const KEY = "kw_pending_payment";
export type PendingPayment = { orderId: string; payToken: string; invoice?: string | null; amount?: number };

export function rememberPendingPayment(p: PendingPayment) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...p, at: Date.now() }));
  } catch {
    /* private mode: the return page then asks for the invoice number instead */
  }
}

export function readPendingPayment(): PendingPayment | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as PendingPayment & { at?: number };
    // a day is plenty: after that it belongs to an old visit
    if (!p?.orderId || (p.at && Date.now() - p.at > 24 * 60 * 60 * 1000)) return null;
    return p;
  } catch {
    return null;
  }
}

export function forgetPendingPayment() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}
