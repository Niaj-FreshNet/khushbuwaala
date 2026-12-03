"use client";

import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { IProduct, IProductVariant } from "@/types/product.types";
import { offeredVariants, pickStartingVariant } from "@/lib/productPricing";

/** "12ml", "6gm": how a size is written in the page address (?size=12ml). */
const sizeKey = (v: IProductVariant) =>
  `${String(v.size ?? "").trim()}${String(v.unit ?? "").trim()}`.toLowerCase().replace(/\s+/g, "");

interface ProductSelectionContextValue {
  selectedVariant: IProductVariant | null;
  setSelectedVariant: React.Dispatch<React.SetStateAction<IProductVariant | null>>;

  quantity: number;
  setQuantity: React.Dispatch<React.SetStateAction<number>>;

  isWishlisted: boolean;
  toggleWishlist: () => void;
}

const ProductSelectionContext = createContext<ProductSelectionContextValue | undefined>(
  undefined
);

function getDefaultVariant(product: IProduct): IProductVariant | null {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if (!variants.length) return null;

  return pickStartingVariant(variants);
}

export function ProductSelectionProvider({
  product,
  children,
}: {
  product: IProduct;
  children: ReactNode;
}) {
  const defaultVariant = useMemo(() => getDefaultVariant(product), [product]);

  const [selectedVariant, setSelectedVariant] = useState<IProductVariant | null>(
    defaultVariant
  );

  // A link with ?size=12ml opens on that size (if it is on sale); otherwise the default size.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("size")?.toLowerCase();
    const fromLink = wanted
      ? offeredVariants(Array.isArray(product?.variants) ? product.variants : []).find((v) => sizeKey(v) === wanted)
      : undefined;
    setSelectedVariant(fromLink ?? defaultVariant);
  }, [defaultVariant, product]);

  // The chosen size is kept in the address (refresh or share: same size). The default size keeps a clean link.
  useEffect(() => {
    if (!selectedVariant) return;
    const url = new URL(window.location.href);
    const isDefault = defaultVariant ? sizeKey(selectedVariant) === sizeKey(defaultVariant) : false;
    if (isDefault) url.searchParams.delete("size");
    else url.searchParams.set("size", sizeKey(selectedVariant));
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }, [selectedVariant, defaultVariant]);
  const [quantity, setQuantity] = useState<number>(1);
  const [isWishlisted, setIsWishlisted] = useState<boolean>(false);

  const toggleWishlist = () => setIsWishlisted((prev) => !prev);

  const value = useMemo<ProductSelectionContextValue>(
    () => ({
      selectedVariant,
      setSelectedVariant,
      quantity,
      setQuantity,
      isWishlisted,
      toggleWishlist,
    }),
    [selectedVariant, quantity, isWishlisted]
  );

  return (
    <ProductSelectionContext.Provider value={value}>
      {children}
    </ProductSelectionContext.Provider>
  );
}

export function useProductSelectionOptional() {
  return useContext(ProductSelectionContext);
}

export function useProductSelection() {
  const ctx = useContext(ProductSelectionContext);
  if (!ctx)
    throw new Error(
      "useProductSelection must be used within a ProductSelectionProvider"
    );
  return ctx;
}
