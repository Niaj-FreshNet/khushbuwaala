"use client";

// Pre-order: the product shows its stock to customers (an admin switch) and has run out. It is never
// "out of stock" and never disabled, it just ships later. The backend decides (`isPreOrder`); products
// with the switch off always arrive here as normal, available products.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useT } from "@/i18n/client";
import { apiFetch } from "@/lib/apiFetch";
import type { CartItem } from "@/types/cart.types";
import { cn } from "@/lib/utils";

const NoteContext = createContext<string | null>(null);

/** The owner's own note for this language ("Ships in 3-7 days"), from the admin's storefront settings. */
export function PreOrderNoteProvider({ note, children }: { note: string; children: ReactNode }) {
  return <NoteContext.Provider value={note}>{children}</NoteContext.Provider>;
}

export function usePreOrderNote(): string {
  const note = useContext(NoteContext);
  const fallback = useT().preOrder.note;
  return note || fallback;
}

export function PreOrderBadge({ className }: { className?: string }) {
  const label = useT().preOrder.label;
  return (
    <span className={cn("inline-block shrink-0 whitespace-nowrap rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold leading-4 text-amber-900", className)}>
      {label}
    </span>
  );
}

/** Badge and shipping note side by side. Draws nothing for a normal product. */
export function PreOrderLine({ show, className }: { show?: boolean; className?: string }) {
  const note = usePreOrderNote();
  if (!show) return null;
  return (
    <span className={cn("flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-stone-700", className)}>
      <PreOrderBadge />
      <span>{note}</span>
    </span>
  );
}

type Fresh = { key: string; at: number; result: Promise<Set<string> | null> };
let latest: Fresh | null = null;

/** Which of these products are a pre-order now. Null when the shop's API cannot be reached. */
function fetchPreOrders(key: string): Promise<Set<string> | null> {
  // the cart page, the drawer and the checkout ask for the same products: one request answers all
  if (latest && latest.key === key && Date.now() - latest.at < 30_000) return latest.result;
  const result = apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/discover?ids=${key}&limit=100`)
    .then((res) => (res.ok ? res.json() : null))
    .then((body) =>
      Array.isArray(body?.data)
        ? new Set<string>((body.data as { id: string; isPreOrder?: boolean }[]).filter((p) => p.isPreOrder === true).map((p) => p.id))
        : null
    )
    .catch(() => null);
  latest = { key, at: Date.now(), result };
  return result;
}

/**
 * Tells for a cart line whether it will be a pre-order. The cart lives on the device and may be days
 * old, so the answer is read fresh; until it arrives (or without a connection) the line's own copy is
 * used. Only what is shown: the server decides again when the order is placed.
 */
export function useCartPreOrders(items: CartItem[]): (item: CartItem) => boolean {
  const key = useMemo(() => [...new Set(items.map((i) => i.product?.id).filter(Boolean))].sort().join(","), [items]);
  const [fresh, setFresh] = useState<{ key: string; ids: Set<string> } | null>(null);

  useEffect(() => {
    if (!key) return;
    let current = true;
    fetchPreOrders(key).then((ids) => {
      if (current && ids) setFresh({ key, ids });
    });
    return () => {
      current = false;
    };
  }, [key]);

  return (item) => (fresh?.key === key ? fresh.ids.has(item.product?.id) : item.product?.isPreOrder === true);
}
