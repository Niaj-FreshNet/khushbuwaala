"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ShoppingCart,
  Tag,
  Minus,
  Plus,
  Zap,
  CheckIcon,
  Phone,
  Share2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { IProduct, IProductVariant, IDiscount } from "@/types/product.types";
import { MdWhatsapp } from "react-icons/md";
import { toast } from "sonner";
import { useLocale, useT } from "@/i18n/client";
import { fill } from "@/i18n/format";
import { localizePath } from "@/i18n/config";
import { siteConfig } from "@/config/site";
import { nameBnFor } from "@/i18n/product";
import { isInspired } from "@/lib/inspired";
import { BEST_SELLER_UNITS, sizeSavingPercent } from "@/lib/productPricing";
import { PreOrderLine } from "@/components/ReusableUI/PreOrder";
import KhushbuwaaliEntry from "@/components/Modules/Khushbuwaali/KhushbuwaaliEntry";

type Props = {
  product: Partial<IProduct>;
  selectedVariantId?: string | number;
  discount: IDiscount | null;
  discountedPrice: number;
  currentPrice: number;
  quantity: number;
  selectedSizeLabel: string;
  availableVariants: IProductVariant[];

  // handlers (from client)
  onSelectVariant: (variant: IProductVariant) => void;
  onQtyDec: () => void;
  onQtyInc: () => void;
  onAddToCart: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onBuyNow: () => void;

  isAddingToCart: boolean;
  isBuyingNow: boolean;
  isPending: boolean;
};

export default function ProductDetailsUI({
  product,
  selectedVariantId,
  discount,
  discountedPrice,
  currentPrice,
  quantity,
  selectedSizeLabel,
  availableVariants,
  onSelectVariant,
  onQtyDec,
  onQtyInc,
  onAddToCart,
  onBuyNow,
  isAddingToCart,
  isBuyingNow,
  isPending,
}: Props) {
  const [copied, setCopied] = useState(false);
  const t = useT();
  const p = t.product;
  const locale = useLocale();
  const nameBn = nameBnFor(product.name || "", product.nameBn, locale);
  const offText = discount
    ? fill(p.off, { v: discount.type === "percentage" ? `${Math.round(discount.value)}%` : `৳${discount.value.toLocaleString("en-US")}` })
    : "";
  // The product's clean address for WhatsApp, sharing and copy: no tracking tags (fbclid, utm),
  // no size or other query, just khushbuwaala.com/product/<slug> (with /bn for Bangla readers)
  const productUrl = `${siteConfig.url}${localizePath(`/product/${product.slug}`, locale)}`;

  // Populate URL safely on client mount to prevent SSR hydration mismatch

  // WhatsApp message generation
  const handleWhatsAppOrder = () => {
    const phoneNumber = "8801777152588";
    const shareUrl = productUrl;
    const effectivePrice = discount ? discountedPrice : currentPrice;
    const totalPrice = effectivePrice * quantity;

    const message = [
      p.waGreeting,
      fill(p.waProduct, { v: product.name || "" }),
      fill(p.waSize, { v: selectedSizeLabel }),
      fill(p.waQty, { v: quantity }),
      fill(p.waPrice, { price: effectivePrice.toLocaleString("en-US"), total: totalPrice.toLocaleString("en-US") }),
      shareUrl ? fill(p.waLink, { v: shareUrl }) : "",
      p.waClosing,
    ]
      .filter(Boolean)
      .join("\n");

    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const handleCallOrder = () => {
    window.location.href = "tel:+8801777152588";
  };

  // the phone's own share sheet; on a computer the link is copied
  const handleShare = async () => {
    const title = product?.name || t.common.siteName;
    if (!navigator.share) return handleCopyLink();
    try {
      await navigator.share({ title, text: fill(p.checkOut, { name: title }), url: productUrl });
    } catch {
      // closed without sharing
    }
  };

  const handleCopyLink = async () => {
    try {
      const url = productUrl;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(p.linkCopied, { duration: 1000 }); // Toast dismisses after 1s
      setTimeout(() => setCopied(false), 1200); // Button reverts back after 1.2s
    } catch {
      toast.error(p.copyFailed, { duration: 1500 });
    }
  };

  return (
    <div className="space-y-1 sm:space-y-2">
      {/* Header Section */}
      <div className="space-y-2 sm:space-y-2">
        {/* Discount Badge */}
        <div className="flex items-center gap-3 flex-wrap">
          {discount && (
            <Badge className="bg-green-600 bg-linear-to-r from-green-600 to-emerald-500 text-white px-3 py-1 sm:px-4 shadow-xs sm:shadow-sm">
              <Tag className="w-3 h-3 mr-2" />
              {offText}
            </Badge>
          )}
        </div>

        {/* Product Name */}
        <div className="space-y-1">
          {(product.salesCount ?? 0) >= BEST_SELLER_UNITS && (
            <span className="inline-block rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs sm:text-sm font-bold text-amber-800">
              {p.bestSeller}
            </span>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight tracking-tight">
            {product.name}
          </h1>
          {nameBn && <p lang="bn" className="text-base sm:text-lg font-semibold text-gray-600 leading-snug">{nameBn}</p>}
          {/* an inspired oil says so right under its name: it is Khushbuwaala's own oil, not the original */}
          {isInspired(product) && product.name && (
            <p className="text-sm text-gray-600 leading-snug">{fill(p.inspiredLine, { name: product.name })}</p>
          )}
        </div>

        {/* Price Section */}
        <div className="pb-1">
          <div className="relative flex items-center justify-between gap-3">
            {/* Left: Prices */}
            <div className="flex items-baseline gap-2 sm:gap-2.5 min-w-0">
              <span className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight shrink-0">
                ৳{(discount ? discountedPrice : currentPrice).toLocaleString("en-US")}
              </span>
              {discount && (
                <span className="text-sm sm:text-base text-gray-500 line-through truncate font-medium">
                  ৳{currentPrice.toLocaleString("en-US")}
                </span>
              )}
            </div>

            {/* Right: Responsive Text */}
            {discount && (
              <div className="text-right shrink-0">
                {/* Mobile: Compact Pill Badge */}
                <div className="sm:hidden text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-lg">
                  {fill(p.save, { n: (currentPrice - discountedPrice).toLocaleString("en-US") })}
                  <span className="text-emerald-600/80 font-medium ml-1">
                    ({discount.type === "percentage" ? offText : `৳${discount.value.toLocaleString("en-US")}`})
                  </span>
                </div>

                {/* Desktop: Full Original Two-Line Text */}
                <div className="hidden sm:block">
                  <div className="text-md font-bold text-green-600 leading-tight">
                    {fill(p.youSave, { n: (currentPrice - discountedPrice).toLocaleString("en-US") })}
                  </div>
                  <div className="text-xs text-green-700 leading-tight mt-0.5">
                    {fill(p.thatsOff, { v: discount.type === "percentage" ? `${Math.round(discount.value)}%` : `৳${discount.value.toLocaleString("en-US")}` })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Size Selection */}
      <div className="space-y-1.5 pb-2 sm:space-y-2">
        <div className="flex items-center gap-3">
          <h3 className="text-sm sm:text-md font-bold text-gray-900">{p.chooseSize}</h3>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-4">
          {availableVariants.map((variant) => {
            const label = `${variant.size} ${variant.unit.toLowerCase()}`;
            const isSelected = selectedVariantId ? variant.id === selectedVariantId : selectedSizeLabel === label;
            // A running sale already says what is off; the size saving is for the normal price.
            const saving = discount ? null : sizeSavingPercent(product.variants, variant);

            return (
              <button
                key={variant.id}
                onClick={() => onSelectVariant(variant)}
                type="button"
                className={cn(
                  "group relative p-1.5 sm:p-2.5 rounded-xl border transition-all duration-200 active:scale-[0.98] sm:hover:scale-105 cursor-pointer",
                  isSelected
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs sm:shadow-sm ring-2 ring-emerald-200"
                    : "border-gray-200 bg-white text-gray-700 hover:border-emerald-300 hover:bg-emerald-50"
                )}
              >
                {/* Per-variant discount pill badge */}
                {/* {hasDiscount && (
                  <div className="absolute -top-2 -right-1.5 bg-emerald-700 text-white text-[11px] sm:text-[11px] font-semibold px-1.5 py-0.2 rounded-full shadow-2xs">
                    {vDiscount.type === "percentage"
                      ? `-${Math.round(vDiscount.value)}%`
                      : `-৳${Math.round(vDiscount.value)}`}
                  </div>
                )} */}

                {isSelected && (
                  <div className="absolute -bottom-1.5 -right-1.5 w-5 h-5 bg-emerald-600 rounded-full flex items-center justify-center shadow-2xs">
                    <CheckIcon className="w-3.5 h-3.5 text-white" />
                  </div>
                )}

                <div className="text-center">
                  <div className="font-bold text-sm sm:text-sm tracking-tight">{label}</div>
                  {!!saving && (
                    <div className="mt-0.5 text-[11px] font-bold leading-tight text-emerald-700">
                      {fill(p.sizeSave, { n: saving })}
                    </div>
                  )}

                  {/* <div className="flex items-center justify-center gap-1.5 mt-0.5 flex-wrap">
                    {hasDiscount ? (
                      <>
                        <span className="text-xs sm:text-sm text-gray-600">
                          ৳{variantFinalPrice.toLocaleString("en-US")}
                        </span>
                        <span className="text-[11px] sm:text-xs text-gray-500 line-through">
                          ৳{variant.price.toLocaleString("en-US")}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs sm:text-sm text-gray-600 font-semibold">
                        ৳{variant.price.toLocaleString("en-US")}
                      </span>
                    )}
                  </div> */}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quantity Selection */}
      <div className="px-2 sm:px-3 py-1 bg-white rounded-2xl border border-gray-200">
        <div className="flex items-center justify-between gap-3">
          <div className="leading-tight">
            <h3 className="text-sm sm:text-base font-bold text-gray-900">
              {p.quantity}
            </h3>
          </div>

          {/* Stepper */}
          <div className="flex items-center border border-gray-200 rounded-xl bg-gray-50 overflow-hidden select-none touch-manipulation">
            <button
              onClick={onQtyDec}
              disabled={quantity <= 1}
              type="button"
              aria-label={p.decrease}
              className="w-7 h-7 sm:w-12 sm:h-12 flex items-center justify-center hover:bg-gray-100 active:bg-gray-200 disabled:opacity-40 cursor-pointer"
            >
              <Minus className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <div className="min-w-12 sm:min-w-22.5 h-9 sm:h-12 bg-white border-x border-gray-200 flex items-center justify-center">
              <span className="font-bold text-gray-900 text-base sm:text-lg">
                {quantity}
              </span>
            </div>

            <button
              onClick={onQtyInc}
              disabled={quantity >= 100}
              type="button"
              aria-label={p.increase}
              className="w-9 h-9 sm:w-12 sm:h-12 flex items-center justify-center hover:bg-gray-100 active:bg-gray-200 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Total Price */}
          <div className="text-right shrink-0 leading-tight">
            <div className="text-[11px] sm:text-sm text-gray-500 font-medium">
              {p.total}
            </div>
            <div className="text-lg sm:text-xl font-bold text-gray-900">
              ৳{(discountedPrice * quantity).toLocaleString("en-US")}
            </div>
          </div>
        </div>
      </div>

      {product.isPreOrder && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2">
          <PreOrderLine show className="text-sm sm:text-base" />
        </div>
      )}

      {/* Primary Action Buttons (Add to Cart + Buy Now) */}
      <div id="action-buttons" className="flex flex-col sm:flex-row gap-1.5 sm:gap-2 mt-2 sm:mt-3 w-full">
        <Button
          className={cn(
            "flex-1 h-12 sm:h-13 text-sm sm:text-base font-bold rounded-xl transition-all duration-300 active:scale-[0.99] sm:hover:scale-[1.01] cursor-pointer",
            isAddingToCart
              ? "bg-gray-400 cursor-not-allowed text-white"
              : "bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs sm:shadow-sm"
          )}
          onClick={(e) => onAddToCart(e)}
          disabled={isAddingToCart || isBuyingNow}
        >
          {isAddingToCart ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin h-4 w-4 border-b-2 border-white rounded-full" />
              <span>{p.adding}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              <span>{product.isPreOrder ? t.preOrder.add : p.addToCart}</span>
            </div>
          )}
        </Button>

        <Button
          className={cn(
            "flex-1 h-12 sm:h-13 text-sm sm:text-base font-bold rounded-xl transition-all duration-300 active:scale-[0.99] sm:hover:scale-[1.01] cursor-pointer",
            isBuyingNow
              ? "bg-gray-400 cursor-not-allowed text-white"
              : "bg-buy hover:bg-buy-hover text-white shadow-xs sm:shadow-sm"
          )}
          onClick={onBuyNow}
          disabled={isAddingToCart || isBuyingNow || isPending}
        >
          {isBuyingNow ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin h-4 w-4 border-b-2 border-white rounded-full" />
              <span>{p.processing}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5" />
              <span>{product.isPreOrder ? t.preOrder.label : p.buyNow}</span>
            </div>
          )}
        </Button>
      </div>

      {/* Other ways to order: outlined, so Add to Cart and Buy Now stay the two strong buttons */}
      <div className="flex flex-row gap-2 mt-1.5 mb-2.5 w-full">
        <Button
          type="button"
          variant="outline"
          onClick={handleWhatsAppOrder}
          className="flex-1 h-10 sm:h-11 px-2 sm:px-4 border-gray-300 bg-white hover:bg-emerald-50 active:bg-emerald-50 text-whatsapp hover:text-whatsapp-hover font-bold rounded-xl shadow-none transition-all duration-200 active:scale-[0.98] cursor-pointer"
        >
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            <MdWhatsapp className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span className="text-xs sm:text-sm tracking-tight truncate">{p.orderWhatsapp}</span>
          </div>
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={handleCallOrder}
          className="flex-1 h-10 sm:h-11 px-2 sm:px-4 border-gray-300 bg-white hover:bg-gray-50 active:bg-gray-100 text-gray-900 hover:text-gray-900 font-bold rounded-xl shadow-none transition-all duration-200 active:scale-[0.98] cursor-pointer"
        >
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="text-xs sm:text-sm tracking-tight truncate">{p.callOrder}</span>
          </div>
        </Button>
      </div>

      {/* One quiet line: a question about the scent, or sending it to someone */}
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        {product.slug && <KhushbuwaaliEntry slug={product.slug} name={product.name || product.slug} />}
        <button type="button" onClick={handleShare} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900">
          <Share2 className="h-4 w-4" /> {copied ? p.copied : p.share}
        </button>
      </div>
    </div>
  );
}
