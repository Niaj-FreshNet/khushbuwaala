"use client";

import Image from "next/image";
import Link from "@/i18n/client"
import { useState, useMemo, useRef, useTransition, useCallback } from "react";
import { useLocaleRouter as useRouter, useLocale, useT } from "@/i18n/client"
import { fill } from "@/i18n/format"
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heart, Eye, Zap, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import type { ListDiscount, ProductCardProduct } from "@/types/product.types";
import { activeAutoDiscount, pickStartingVariant, sizeSavingPercent } from "@/lib/productPricing";
import { PreOrderBadge, usePreOrderNote } from "./PreOrder";
import flyToCart from "../Modules/Product/FlyToCart";
import { kwPushAddToCart, kwPushBeginCheckout, kwCategoryName } from "@/lib/Analytics/kwEcom";

type CardVariant = NonNullable<ProductCardProduct["variants"]>[number];

// The size a card shows and sells: the product's default size (see pickStartingVariant).
function pickCardVariant(product: ProductCardProduct): CardVariant | null {
  return pickStartingVariant(product.variants);
}

function variantLabel(v: CardVariant) {
  const size = Number(v?.size);
  const unit = String(v?.unit || "").trim().toLowerCase();
  if (!size || !unit) return null;
  return `${size} ${unit}`;
}

// The sign is written by hand: Safari puts it after the number when Intl formats BDT.
const formatPriceBDT = (price: number) => "৳" + Math.round(Number(price) || 0).toLocaleString("en-US");

// Product lists send the running sale as one `discount`; the product page's own data sends
// `discounts` (possibly per size). Both are understood.
function getActiveDiscount(product: ProductCardProduct, variant: CardVariant | null): ListDiscount | null {
  if (product.discount && typeof product.discount === "object") return product.discount;
  return activeAutoDiscount(product, variant);
}

function computeDiscountedPrice(basePrice: number, discount: ListDiscount | null) {
  if (!discount) return basePrice;
  if (discount.type === "percentage" && typeof discount.value === "number") {
    return Math.max(0, Math.round(basePrice * (1 - discount.value / 100)));
  }
  if (discount.type === "fixed" && typeof discount.value === "number") {
    return Math.max(0, Math.round(basePrice - discount.value));
  }
  if (typeof discount.price === "number") return Math.round(discount.price);
  return basePrice;
}

interface ProductCardProps {
  product: ProductCardProduct;
  className?: string;
  onQuickView?: () => void;
  /** First row of a page: load the picture straight away */
  priority?: boolean;
}

export function ProductCard({
  product,
  className,
  onQuickView,
  priority = false,
}: ProductCardProps) {
  const cart = useCart();
  const wishlist = useWishlist();
  const router = useRouter();
  const t = useT();
  const c = t.card;
  const preOrderNote = usePreOrderNote();
  const bangla = useLocale() === "bn";
  const [, startTransition] = useTransition();

  const [imageError, setImageError] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);

  const [touchHover, setTouchHover] = useState(false);
  // The second photo is only fetched once the shopper shows interest (mouse over, or a swipe on the
  // card). It used to be in every card from the start: invisible, but downloaded as soon as the
  // card scrolled into view, which doubled the picture data on phones.
  const [wantAlt, setWantAlt] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const onTouchStartCard = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
    setTouchHover(false);
  };

  const onTouchMoveCard = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = Math.abs(e.touches[0].clientX - touchStart.current.x);
    const dy = Math.abs(e.touches[0].clientY - touchStart.current.y);
    if (dx > 8 || dy > 8) {
      setTouchHover(true);
      setWantAlt(true);
    }
  };

  const onTouchEndCard = () => {
    window.setTimeout(() => setTouchHover(false), 450);
    touchStart.current = null;
  };

  const productId = product.id ?? product.slug ?? product.name;
  const selectedVariant = useMemo(() => pickCardVariant(product), [product]);
  const activeDiscount = useMemo(() => getActiveDiscount(product, selectedVariant), [product, selectedVariant]);

  const basePrice = selectedVariant?.price ?? product.minPrice ?? product.price ?? 0;
  const discountedPrice = activeDiscount ? computeDiscountedPrice(basePrice, activeDiscount) : basePrice;

  const discountPercentLabel = useMemo(() => {
    if (!activeDiscount) return null;
    if (activeDiscount.type === "percentage" && typeof activeDiscount.value === "number") {
      return `-${Math.round(activeDiscount.value)}%`;
    }
    if (activeDiscount.type === "fixed" && typeof activeDiscount.value === "number") {
      return `৳${Math.round(activeDiscount.value)}`;
    }
    return null;
  }, [activeDiscount]);

  // One small label at most on the picture: a sale or a pre-order comes before the size saving.
  const sizeSaving =
    activeDiscount || product.isPreOrder ? null : sizeSavingPercent(product.variants, selectedVariant);

  const selectedSizeLabel = useMemo(() => {
    const label = selectedVariant ? variantLabel(selectedVariant) : null;
    return label ?? "6 ml";
  }, [selectedVariant]);

  const showSizeHint = Boolean(selectedVariant) && (product.variants?.length ?? 0) > 1;

  const accords = useMemo(() => {
    // Bangla pages: the scent families in Bangla when the API sent them
    const families = bangla && product.familiesBn?.length ? product.familiesBn : product.families;
    const list: (string | { name?: string })[] =
      Array.isArray(families) && families.length ? families : product.accords ?? product.fragrances ?? [];
    return list
      .map((item) => (typeof item === "string" ? item : item?.name))
      .filter((name): name is string => Boolean(name));
  }, [product, bangla]);

  const isWishlisted = wishlist?.isInWishlist?.(productId) ?? false;

  const handleAddToCart = async (e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    e.preventDefault();
    if (isAddingToCart || isBuyingNow) return;

    const fromEl = e.currentTarget;
    setIsAddingToCart(true);

    try {
      cart.addToCart(product, 1, selectedSizeLabel, discountedPrice);

      kwPushAddToCart({
        currency: "BDT",
        value: discountedPrice,
        items: [
          {
            item_id: String(productId),
            item_name: product.name,
            item_brand: product.brand || "Khushbuwaala",
            item_category: kwCategoryName(product),
            item_variant: selectedSizeLabel,
            price: discountedPrice,
            quantity: 1,
          },
        ],
      });

      if (fromEl) {
        flyToCart(fromEl, product.primaryImage);
      } else {
        window.dispatchEvent(new CustomEvent("kw:open-cart"));
      }
    } catch (err) {
      console.error("Cart error:", err);
      toast.error(c.addFailed);
    } finally {
      setTimeout(() => setIsAddingToCart(false), 600);
    }
  };

  const handleBuyNow = useCallback(
    async (e: React.MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      e.preventDefault();
      if (isBuyingNow || isAddingToCart) return;

      setIsBuyingNow(true);
      try {
        cart.addToCart(product, 1, selectedSizeLabel, discountedPrice);

        kwPushBeginCheckout({
          currency: "BDT",
          value: discountedPrice,
          items: [
            {
              item_id: String(productId),
              item_name: product.name,
              item_brand: product.brand || "Khushbuwaala",
              item_category: kwCategoryName(product),
              item_variant: selectedSizeLabel,
              price: discountedPrice,
              quantity: 1,
            },
          ],
        });

        await new Promise((r) => setTimeout(r, 200));
        startTransition(() => {
          router.push("/checkout");
        });
      } catch (err) {
        console.error("Buy now failed:", err);
        toast.error(c.checkoutFailed);
      } finally {
        setIsBuyingNow(false);
      }
    },
    [cart, product, selectedSizeLabel, discountedPrice, productId, router, isBuyingNow, isAddingToCart, c.checkoutFailed]
  );

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!wishlist) return;
    if (isWishlisted) {
      wishlist.removeFromWishlist?.(productId);
    } else {
      wishlist.addToWishlist?.(product);
    }
  };

  const productSlug = product.slug ?? product.name?.toLowerCase().replace(/ /g, "-") ?? productId;
  const productLink = `/product/${productSlug}`;

  return (
    <Link href={productLink} aria-label={fill(c.view, { name: product.name })} className="block w-full select-none group">
      <Card
        onMouseEnter={() => setWantAlt(true)}
        onTouchStart={onTouchStartCard}
        onTouchMove={onTouchMoveCard}
        onTouchEnd={onTouchEndCard}
        className={cn(
          // gap-0: the base card puts 24px between its children, which left empty bands above the name
          // and above the buttons
          "w-full flex flex-col gap-0 overflow-hidden rounded-xl bg-white border border-gray-100 shadow-2xs hover:shadow-md transition-all duration-300 hover:border-emerald-200 p-0",
          className
        )}
      >
        {/* Visual Box: aspect-[1/1.05] crops out the redundant bottom white strip from the bottle photo */}
        <div className="relative aspect-square w-full overflow-hidden bg-gray-50/80 shrink-0">
          <Image
            src={!imageError ? product.primaryImage : "/placeholder.png"}
            alt={product.name}
            fill
            sizes="(max-width:640px) 50vw, (max-width:1200px) 33vw, 20vw"
            className={cn(
              "object-cover object-top transition-all duration-700 ease-out",
              wantAlt && product.otherImages && product.otherImages.length > 0
                ? "group-hover:opacity-0 group-hover:scale-105"
                : "group-hover:scale-105"
            )}
            priority={priority}
            onError={() => setImageError(true)}
          />

          {wantAlt && product.otherImages && product.otherImages.length > 0 && !imageError && (
            <Image
              src={product.otherImages[0]}
              alt={fill(c.altView, { name: product.name })}
              fill
              sizes="(max-width:640px) 50vw, (max-width:1200px) 33vw, 20vw"
              className={cn(
                "object-cover object-top absolute inset-0 transition-all duration-700 ease-out",
                touchHover
                  ? "opacity-100 scale-105"
                  : "opacity-0 group-hover:opacity-100 group-hover:scale-105"
              )}
            />
          )}

          {/* Floating actions: always visible (phones have no hover) */}
          <div className="absolute bottom-2 right-2 z-10 flex flex-col-reverse gap-1.5 items-center">
            {/* Wishlist Button - Frosted Glass Aesthetic */}
            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label={fill(isWishlisted ? t.product.wishlistRemove : t.product.wishlistAdd, { name: product.name })}
              aria-pressed={isWishlisted}
              className={cn(
                "min-h-0! w-8 h-8 aspect-square rounded-full border shadow-xs transition-all duration-200 active:scale-90 p-0 flex items-center justify-center shrink-0 cursor-pointer",
                isWishlisted
                  ? "bg-white border-red-200 text-red-600"
                  : "bg-white/85 hover:bg-white border-white/70 text-gray-700 hover:text-red-600"
              )}
            >
              <Heart
                className={cn(
                  "w-4 h-4 transition-all shrink-0",
                  isWishlisted && "fill-current text-red-600"
                )}
              />
            </button>

            {/* Quick View Button - Frosted Glass Aesthetic */}
            {onQuickView && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onQuickView();
                }}
                aria-label={fill(c.quickView, { name: product.name })}
                className="hidden sm:flex w-7 h-7 sm:w-7.5 sm:h-7.5 aspect-square rounded-full backdrop-blur-md bg-white/40 hover:bg-white/70 border border-white/60 text-gray-800 hover:text-emerald-700 shadow-xs shadow-black/5 transition-all duration-200 active:scale-90 p-0 items-center justify-center shrink-0 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 shrink-0 drop-shadow-xs" />
              </button>
            )}
          </div>

          {/* Pre-order and discount badges */}
          {(discountPercentLabel || product.isPreOrder || sizeSaving) && (
            <div className="absolute bottom-2 left-2 z-10 flex flex-col items-start gap-1 pointer-events-none">
              {product.isPreOrder && <PreOrderBadge className="shadow-xs" />}
              {discountPercentLabel && (
                <span className="px-1.5 py-0.5 rounded-md bg-white text-green-700 text-xs font-bold tracking-tight shadow-xs">
                  {discountPercentLabel}
                </span>
              )}
              {sizeSaving && (
                <span className="px-1.5 py-0.5 rounded-md bg-white text-green-700 text-[11px] font-bold tracking-tight shadow-xs">
                  {fill(t.product.sizeSave, { n: sizeSaving })}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Content Details: Snug spacing, zero dead margins */}
        <div className="px-2 pt-2 pb-0 flex flex-col items-center text-center">
          <h3 className="text-[13px] min-[400px]:text-sm sm:text-base font-semibold text-gray-900 line-clamp-1 group-hover:text-black transition-colors leading-tight">
            {product.name}
          </h3>

          {/* Price, then the size it is for. A product with one size needs no size hint. */}
          <div className="flex items-baseline justify-center gap-1.5 mt-0.5 max-w-full whitespace-nowrap">
            <span className="text-sm font-bold text-gray-900">
              {formatPriceBDT(discountedPrice)}
            </span>
            {activeDiscount && (
              <span className="text-xs text-gray-500 line-through">
                {formatPriceBDT(basePrice)}
              </span>
            )}
            {showSizeHint && (
              <span className="text-xs text-gray-500">/ {selectedSizeLabel}</span>
            )}
          </div>

          {/* A pre-order says when it ships in the place of the scent labels, so cards in a row stay level */}
          {product.isPreOrder ? (
            <p className="mt-1 max-w-full truncate py-1 text-[11px] min-[400px]:text-xs font-medium leading-none text-amber-800">{preOrderNote}</p>
          ) : accords.length > 0 && (
            <div className="flex flex-nowrap justify-center items-center gap-1 mt-1 w-full max-w-full overflow-hidden">
              {accords.slice(0, 3).map((accord: string, idx: number) => (
                <span
                  key={idx}
                  // Two labels on phones (three were cut off at both ends of a narrow card), three from tablets up
                  className={cn(
                    "min-w-0 px-1.5 py-1 bg-gray-50 text-gray-600 text-[11px] min-[400px]:text-xs rounded-md border border-gray-100 leading-none whitespace-nowrap truncate",
                    idx === 2 && "hidden sm:inline-block"
                  )}
                >
                  {accord}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons: Flush beneath accords with only 6px padding */}
        <div className="px-2 pb-2 pt-2 flex items-center gap-1.5">
          <Button
            type="button"
            className={cn(
              "flex-1 min-w-0 shrink h-10 min-h-0! px-2 rounded-lg font-bold text-[13px] min-[400px]:text-sm whitespace-nowrap shadow-xs transition-all duration-200 active:scale-[0.98] cursor-pointer",
              isBuyingNow
                ? "bg-gray-400 cursor-not-allowed text-white"
                : "bg-red-600 bg-linear-to-r from-orange-600 via-red-600 to-rose-600 hover:from-orange-700 hover:via-red-700 hover:to-rose-700 text-white"
            )}
            onClick={handleBuyNow}
            disabled={isBuyingNow || isAddingToCart}
          >
            {isBuyingNow ? (
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
            ) : (
              <span className="flex items-center justify-center gap-1">
                <Zap className="hidden min-[400px]:block h-3.5 w-3.5 shrink-0 fill-current" />
                {product.isPreOrder ? t.preOrder.label : c.buyNow}
              </span>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className={cn(
              "w-9 min-[360px]:w-10 h-10 min-h-0! rounded-lg border-emerald-700/30 text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900 transition-all duration-200 active:scale-95 shrink-0 p-0 flex items-center justify-center cursor-pointer",
              isAddingToCart && "bg-emerald-50 cursor-not-allowed"
            )}
            onClick={handleAddToCart}
            disabled={isAddingToCart || isBuyingNow}
            title={product.isPreOrder ? t.preOrder.add : c.addToCart}
            aria-label={fill(product.isPreOrder ? t.preOrder.addNamed : c.addNamed, { name: product.name })}
          >
            {isAddingToCart ? (
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-emerald-700" />
            ) : (
              <ShoppingCart className="h-4 w-4" />
            )}
          </Button>
        </div>
      </Card>
    </Link>
  );
}

export default ProductCard;