import { cache } from "react";
import { IProductResponse } from "@/types/product.types";
import { apiFetch } from "@/lib/apiFetch";

/**
 * The product, or null ONLY when the API says there is no such product (unknown or hidden).
 *
 * Everything else (timeout, network error, 5xx, 429, an answer that makes no sense) throws. The
 * product page turns null into "Product Not Found" with noindex and Next keeps that page, so a
 * short API hiccup must never look like a missing product. When this throws, Next goes on serving
 * the last good page; if there is none yet, the visitor gets the product page's error.tsx (status 500).
 */
// ✅ Dedupes fetch between generateMetadata + page render in same request
export const getProductBySlug = cache(async (slug: string): Promise<IProductResponse | null> => {
  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/products/get-product-by-slug/${slug}`,
    {
      // ✅ ISR cache
      next: {
        revalidate: 300,
        tags: [`product-${slug}`],
      },
    }
  );

  // The API's own "not found" is JSON with success: false. A 404 without it comes from something
  // in front of the API (a wrong address, the web server during a restart) and says nothing about the product.
  if (res.status === 404) {
    const body = await res.json().catch(() => null);
    if (body?.success === false) return null;
  }
  if (!res.ok) throw new Error(`Product "${slug}" could not be loaded: the API answered ${res.status}`);

  const body = await res.json();
  if (!body?.data) throw new Error(`Product "${slug}" could not be loaded: the API sent no product`);
  return body.data;
});
