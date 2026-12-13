"use client";

// A product the scent guide recommends: picture, why it fits, the sizes with their real price, and add to
// cart on the spot. Opening and adding are counted (which recommendations lead to a sale).
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link, { useLocale, useLocaleRouter, useT } from "@/i18n/client";
import { fill } from "@/i18n/format";
import { BadgeCheck, Check, Heart, Home, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PreOrderLine } from "@/components/ReusableUI/PreOrder";
import { useCart } from "@/redux/store/hooks/useCart";
import { useWishlist } from "@/redux/store/hooks/useWishlist";
import { kwCartItems, kwPushAddToCart, kwPushBeginCheckout } from "@/lib/Analytics/kwEcom";
import { offeredVariants, pickStartingVariant } from "@/lib/productPricing";
import { readTryList, toggleTry, type PickCard } from "@/lib/khushbuwaali";
import { guideEvent, trackPick } from "@/lib/scentGuide";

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

const sizeLabel = (s: { size: number; unit: string }) => `${s.size} ${s.unit.toLowerCase()}`;

/** To the checkout with everything in the cart (not a "Buy Now" product left over from before). */
export function useGuideCheckout() {
  const { cartItems, proceedToCartCheckout } = useCart();
  const router = useLocaleRouter();
  return () => {
    const items = kwCartItems(cartItems);
    kwPushBeginCheckout({ currency: "BDT", value: items.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 1), 0), items });
    guideEvent("checkout");
    proceedToCartCheckout();
    router.push("/checkout");
  };
}

export function PickCardView({ p, chatId, homeVisit, showReasons, best }: { p: PickCard; chatId: string | null; homeVisit: boolean; showReasons?: boolean; best?: boolean }) {
  const t = useT().kw;
  const locale = useLocale();
  const cart = useCart();
  const checkout = useGuideCheckout();
  const wishlist = useWishlist();
  const saved = wishlist.isInWishlist(p.id);
  const [inList] = useInTryList(p.slug);
  const sizes = useMemo(() => {
    const offered = offeredVariants(p.sizes);
    const start = p.sizes.find((s) => s.id === p.startSize);
    if (start && !offered.includes(start)) offered[offered.length - 1] = start;
    return offered;
  }, [p.sizes, p.startSize]);
  const [sizeId, setSizeId] = useState<string | undefined>(() => p.startSize ?? pickStartingVariant(p.sizes)?.id);
  const size = sizes.find((s) => s.id === sizeId) ?? sizes[0];
  const inCart = !!size && cart.cartItems.some((i) => i.product?.id === p.id && i.selectedSize === sizeLabel(size));

  const name = locale === "bn" && p.nameBn ? p.nameBn : p.name;
  const reasons = showReasons ? p.reasons.map((r) => (locale === "bn" ? r.bn : r.en)) : [];
  const opened = () => trackPick("open", chatId, p.slug);

  const add = () => {
    if (!size) return;
    const label = sizeLabel(size);
    cart.addToCart(
      {
        id: p.id,
        name: p.name,
        slug: p.slug,
        primaryImage: p.image,
        minPrice: p.minPrice,
        isPreOrder: p.isPreOrder,
        variants: p.sizes.map((s) => ({ id: s.id, size: s.size, unit: s.unit, price: s.price })),
      },
      1,
      label,
      size.price
    );
    kwPushAddToCart({
      currency: "BDT",
      value: size.price,
      items: [{ item_id: p.id, item_name: p.name, item_brand: "Khushbuwaala", item_variant: label, price: size.price, quantity: 1 }],
    });
    window.dispatchEvent(new CustomEvent("kw:cart-added"));
    trackPick("cart", chatId, p.slug);
  };

  return (
    <article className={`flex flex-col rounded-2xl border bg-white p-3 ${best ? "border-emerald-700" : "border-gray-200"}`}>
      <div className="flex gap-3">
        <Link href={`/product/${p.slug}`} onClick={opened} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
          {p.image && <Image src={p.image} alt={p.name} fill sizes="96px" className="object-cover object-top" />}
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/product/${p.slug}`} onClick={opened} className="line-clamp-2 text-[15px] font-semibold leading-snug text-gray-900 hover:text-emerald-800">
            {name}
          </Link>
          {p.inspiredBy && <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{fill(t.inspiredBy, { name: p.inspiredBy })}</p>}
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-600">
            {[p.family, ...p.accords.slice(0, 2)].map((w) => (locale === "bn" ? w.bn : w.en)).join(" · ")}
          </p>
          {p.verified && !p.gift && (
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
              <BadgeCheck className="h-3.5 w-3.5" /> {t.checked}
            </p>
          )}
          <PreOrderLine show={p.isPreOrder} className="mt-1" />
        </div>
      </div>

      {reasons.length > 0 && (
        <ul className="mt-2.5 space-y-1 text-[13px] text-gray-700">
          {reasons.slice(0, 3).map((r) => (
            <li key={r} className="flex gap-1.5">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" /> {r}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-3">
        {sizes.length > 1 && (
          <div role="group" aria-label={t.pickSize} className="mb-2.5 flex flex-wrap gap-1.5">
            {sizes.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSizeId(s.id)}
                aria-pressed={s.id === size?.id}
                className={`min-h-0! h-9 rounded-lg border px-2.5 text-xs font-semibold ${
                  s.id === size?.id ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                }`}
              >
                {sizeLabel(s)}
              </button>
            ))}
          </div>
        )}
        {size && (
          <div className="flex items-center justify-between gap-2">
            <p className="text-base font-bold text-gray-900">
              ৳{size.price}
              {size.was !== null && size.was > size.price && (
                <s className="ml-1.5 text-xs font-medium text-gray-500" aria-label={fill(t.was, { n: size.was })}>
                  ৳{size.was}
                </s>
              )}
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              aria-pressed={saved}
              aria-label={saved ? t.saved : t.save}
              title={saved ? t.saved : t.save}
              onClick={() => (saved ? wishlist.removeFromWishlist(p.id) : wishlist.addToWishlist({ id: p.id, name: p.name, slug: p.slug, primaryImage: p.image, minPrice: p.minPrice }))}
              className="h-11 w-11 px-0"
            >
              <Heart className={saved ? "fill-emerald-700 text-emerald-700" : "text-gray-600"} />
            </Button>
            {inCart ? (
              <Button type="button" variant="outline" onClick={checkout} className="h-11 border-emerald-700 text-emerald-800">
                <Check /> {t.added} · {t.checkout}
              </Button>
            ) : (
              <Button type="button" onClick={add} className="h-11">
                <ShoppingBag /> {p.isPreOrder ? t.preOrder : t.addToCart}
              </Button>
            )}
            </div>
          </div>
        )}
        {homeVisit && !p.gift && (
          <button
            type="button"
            onClick={() => toggleTry({ slug: p.slug, name: p.name })}
            aria-pressed={inList}
            className={`mt-2 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border text-[13px] font-semibold ${
              inList ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-gray-200 text-gray-700"
            }`}
          >
            {inList ? <Check className="h-4 w-4" /> : <Home className="h-4 w-4" />} {inList ? t.inTryList : t.tryHome}
          </button>
        )}
      </div>
    </article>
  );
}

/** "Smell them before you buy": shown under the picks when home visits are open. */
export function HomeVisitCta() {
  const t = useT().kw;
  const [, list] = useInTryList("");
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-amber-50 p-4 sm:flex-row sm:items-center">
      <div className="flex-1">
        <p className="font-semibold text-gray-900">{t.homeCtaTitle}</p>
        <p className="mt-0.5 text-sm text-gray-700">{t.homeCtaText}</p>
      </div>
      <Link href="/try-at-home" className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-gray-900 px-5 text-sm font-semibold text-white">
        {t.homeCtaButton}
        {list.length > 0 && <span className="ml-2 rounded-full bg-white/20 px-2 text-xs">{list.length}</span>}
      </Link>
    </div>
  );
}
