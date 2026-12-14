import { apiFetch } from "@/lib/apiFetch";
import { getProductBySlug } from "@/lib/Functions/ServerFn";

// Which product pages the build makes ahead of time (generateStaticParams of /product/[slug]).
//
// One page that fails stops the whole build, and getProductBySlug throws when the API is slow or
// down. So every product is loaded here first and only those that answered are listed. Next keeps
// the answers on disk for the build, so drawing the pages does not ask the API for them again.
// (Answers left by an earlier build would hide a failing API here, so `npm run build` clears them
// first: scripts/clear-fetch-cache.js.)
// A product left out is not lost: its page is built on its first visit.

// Next gives this step 60 seconds. After 30 no new batch is started, and a batch takes at most
// 8 seconds (the limit in apiFetch).
const TIME_BUDGET_MS = 30_000;
const BATCH_SIZE = 8;

async function listProductSlugs(): Promise<string[]> {
  try {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/discover/sitemap`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const body = await res.json();
    const products: { slug?: string }[] = Array.isArray(body?.data?.products) ? body.data.products : [];
    return products.flatMap((p) => (p.slug ? [p.slug] : []));
  } catch {
    return [];
  }
}

async function loadProducts(): Promise<string[]> {
  const stopAt = Date.now() + TIME_BUDGET_MS;
  const slugs = await listProductSlugs();
  const ready: string[] = [];

  for (let i = 0; i < slugs.length && Date.now() < stopAt; i += BATCH_SIZE) {
    const batch = slugs.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(batch.map((slug) => getProductBySlug(slug)));
    results.forEach((result, n) => {
      if (result.status === "fulfilled" && result.value) ready.push(batch[n]);
    });
  }

  // in the deploy log: shows at once when the API was not well during a build
  console.log(`Product pages built ahead: ${ready.length} of ${slugs.length} products`);
  return ready;
}

let loading: Promise<string[]> | undefined;

/** The products whose pages can be built now. Asked once per language, loaded once: both must get the same list. */
export function getPrebuildSlugs(): Promise<string[]> {
  // the development server asks on every page view and builds nothing ahead
  if (process.env.NODE_ENV === "development") return Promise.resolve([]);
  return (loading ??= loadProducts());
}
