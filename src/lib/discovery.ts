import { apiFetch } from "@/lib/apiFetch";
// Shop search + filters: shared types and URL helpers (used on the server and in the browser).
// The address bar is the single source of truth for what the shop shows, so a filtered view can be
// shared, bookmarked, indexed and restored with the back button.

// labelBn / hintBn: the same words in Bangla (for /bn pages)
export type FacetOption = { id: string; label: string; hint?: string; labelBn?: string; hintBn?: string; count: number; selected: boolean };

export const FACET_GROUPS = [
  "category",
  "families",
  "notes",
  "longevity",
  "projection",
  "occasions",
  "times",
  "seasons",
  "gender",
] as const;
export type FacetGroup = (typeof FACET_GROUPS)[number];

export type Facets = Record<FacetGroup, FacetOption[]> & {
  price: { min: number; max: number };
  inStock: number;
  onSale: number;
};

export type DiscoveryVariant = {
  id: string;
  sku?: string;
  unit?: string;
  size?: number;
  price: number;
  stock?: number;
  isDefault?: boolean;
  images?: string[];
  compareAtPrice?: number | null;
};

export type DiscoveryItem = {
  id: string;
  name: string;
  slug: string;
  primaryImage: string;
  otherImages: string[];
  accords: string[];
  variants: DiscoveryVariant[];
  minPrice: number;
  maxPrice: number;
  inStock: boolean;
  /** Shows its stock to customers and has run out: still for sale, ships later. */
  isPreOrder?: boolean;
  averageRating: number;
  reviewCount: number;
  discount?: { type: string; value: number } | null;
  brand: string | null;
  gender: string | null;
  category: { id: string; label: string } | null;
  families: string[];
  longevity: string | null;
  projection: string | null;
  // Bangla: the name as staff wrote it in the admin, and the facts above in Bangla
  nameBn?: string | null;
  familiesBn?: string[];
  longevityBn?: string | null;
  projectionBn?: string | null;
};

export type DiscoveryMeta = {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
  relaxed: boolean;
  sort: SortId;
};

export type DiscoveryResponse = { data: DiscoveryItem[]; meta: DiscoveryMeta; facets: Facets };

export const SORT_OPTIONS = [
  { id: "popular", label: "Most popular" },
  { id: "newest", label: "Newest" },
  { id: "price_asc", label: "Price: low to high" },
  { id: "price_desc", label: "Price: high to low" },
  { id: "name", label: "Name: A to Z" },
] as const;
export type SortId = (typeof SORT_OPTIONS)[number]["id"] | "relevance";

export type ShopState = {
  q: string;
  sort: string;
  page: number;
  minPrice?: number;
  maxPrice?: number;
  inStock: boolean;
  onSale: boolean;
} & Record<FacetGroup, string[]>;

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] ?? "" : v ?? "");
const csv = (v: string | string[] | undefined): string[] =>
  Array.from(new Set(first(v).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)));
const positive = (v: string | string[] | undefined): number | undefined => {
  const n = Number(first(v));
  return first(v) !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
};

/**
 * Category ids before the 2026-12-19 restructure (KHUSHBUWAALA_CATEGORY_PLAN.md) and what they are
 * now, so old links and home page rows saved with an old id still find their products.
 */
export const OLD_CATEGORY_IDS: Record<string, string> = {
  "artificial-oud": "oud-attar",
  "natural-attar-oil": "natural-attar",
  "organic-attar": "natural-attar",
  "perfume-oil-bottles": "accessories",
  "inspired-perfume": "inspired-perfume-oil",
};

/**
 * Old collection addresses and the page that replaced them (next.config.ts redirects them with 308).
 * Links drawn by the shop go straight to the new address, so neither visitors nor search engines
 * pass through a redirect.
 */
const OLD_COLLECTION_PATHS: Record<string, string> = {
  "/artificial-oud": "/oud-attar",
  "/organic-attar": "/natural-attar",
  "/for-women": "/womens-perfume",
  "/oriental-collection": "/oriental-attar",
};

/** "/artificial-oud?x=1" → "/oud-attar?x=1"; any other address is returned unchanged. */
export function currentPath(href: string): string {
  const cut = href.search(/[?#]/);
  const path = cut === -1 ? href : href.slice(0, cut);
  const rest = cut === -1 ? "" : href.slice(cut);
  const query = rest.replace(/([?&]category=)([^&#]+)/, (_m, key: string, ids: string) =>
    key + ids.split(",").map((id) => OLD_CATEGORY_IDS[id] ?? id).join(","),
  );
  return (OLD_COLLECTION_PATHS[path.replace(/\/+$/, "")] ?? path) + query;
}

/** Read the shop state from the address. Old links (?search=, ?specification=) still work. */
export function parseShopState(params: RawParams): ShopState {
  const state = { q: (first(params.q) || first(params.search)).trim().slice(0, 80) } as ShopState;
  for (const group of FACET_GROUPS) state[group] = csv(params[group]);
  state.category = Array.from(new Set(state.category.map((c) => OLD_CATEGORY_IDS[c] ?? c)));
  const oldGender = first(params.specification).toLowerCase();
  if (!state.gender.length && (oldGender === "male" || oldGender === "female")) {
    state.gender = [oldGender === "male" ? "men" : "women"];
  }
  state.sort = first(params.sort);
  state.page = Math.max(1, Math.floor(positive(params.page) ?? 1));
  state.minPrice = positive(params.minPrice);
  state.maxPrice = positive(params.maxPrice);
  state.inStock = first(params.inStock) === "1" || first(params.inStock) === "true";
  state.onSale = first(params.onSale) === "1" || first(params.onSale) === "true";
  return state;
}

/** Query string for a state. `locked` values (a category page's own category) are left out. */
export function toQueryString(state: ShopState, locked: Partial<Record<FacetGroup, string[]>> = {}): string {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  for (const group of FACET_GROUPS) {
    const values = state[group].filter((v) => !(locked[group] ?? []).includes(v));
    if (values.length) p.set(group, values.join(","));
  }
  if (state.minPrice !== undefined) p.set("minPrice", String(state.minPrice));
  if (state.maxPrice !== undefined) p.set("maxPrice", String(state.maxPrice));
  if (state.inStock) p.set("inStock", "1");
  if (state.onSale) p.set("onSale", "1");
  if (state.sort) p.set("sort", state.sort);
  if (state.page > 1) p.set("page", String(state.page));
  return p.toString();
}

export const shopHref = (basePath: string, state: ShopState, locked?: Partial<Record<FacetGroup, string[]>>): string => {
  const qs = toQueryString(state, locked);
  return qs ? `${basePath}?${qs}` : basePath;
};

/** How many filters the customer has switched on (locked ones do not count). */
export function countActiveFilters(state: ShopState, locked: Partial<Record<FacetGroup, string[]>> = {}): number {
  let n = 0;
  for (const group of FACET_GROUPS) n += state[group].filter((v) => !(locked[group] ?? []).includes(v)).length;
  if (state.minPrice !== undefined || state.maxPrice !== undefined) n += 1;
  if (state.inStock) n += 1;
  if (state.onSale) n += 1;
  return n;
}

const API = process.env.NEXT_PUBLIC_API_URL;

/** Server-side fetch of a shop view. Returns null when the API cannot be reached. */
export async function fetchDiscovery(state: ShopState, limit = 24): Promise<DiscoveryResponse | null> {
  const qs = toQueryString(state);
  try {
    const res = await apiFetch(`${API}/discover?${qs}${qs ? "&" : ""}limit=${limit}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const body = await res.json();
    if (!body?.success || !Array.isArray(body.data)) return null;
    return { data: body.data, meta: body.meta, facets: body.facets };
  } catch {
    return null;
  }
}

export type SearchSuggestions = {
  products: {
    id: string;
    name: string;
    slug: string;
    primaryImage: string;
    minPrice: number;
    discount?: { type: string; value: number } | null;
    category: { id: string; label: string } | null;
    families: string[];
    inStock: boolean;
    isPreOrder?: boolean;
    nameBn?: string | null;
    familiesBn?: string[];
  }[];
  filters: { type: "family" | "note" | "occasion" | "category"; id: string; label: string; labelBn?: string; count: number }[];
  total: number;
  relaxed: boolean;
};

/** Browser-side: suggestions while typing. */
export async function fetchSuggestions(q: string, signal?: AbortSignal): Promise<SearchSuggestions | null> {
  try {
    const res = await apiFetch(`${API}/discover/suggest?q=${encodeURIComponent(q)}`, { signal });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.data ?? null;
  } catch {
    return null;
  }
}

/** Where a suggested filter leads. */
export const suggestionHref = (s: SearchSuggestions["filters"][number]): string => {
  const key = s.type === "family" ? "families" : s.type === "note" ? "notes" : s.type === "occasion" ? "occasions" : "category";
  return `/shop?${key}=${encodeURIComponent(s.id)}`;
};

export async function fetchSimilar(slug: string, limit = 8): Promise<DiscoveryItem[]> {
  try {
    const res = await apiFetch(`${API}/discover/similar/${encodeURIComponent(slug)}?limit=${limit}`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const body = await res.json();
    return Array.isArray(body?.data) ? body.data : [];
  } catch {
    return [];
  }
}

export const formatTaka = (n: number): string => `৳${Math.round(n).toLocaleString("en-US")}`;

/**
 * The part of a product a card needs. Listings send the whole record (every size, both prices,
 * timestamps…) and whatever is handed to a card is written into the page twice, so trimming here
 * cuts the HTML of a listing page by more than half on phones.
 * `bangla`: keep the Bangla words too (use `items.map((i) => slimItem(i, locale === "bn"))`).
 */
export function slimItem(item: DiscoveryItem, bangla = false): DiscoveryItem {
  return {
    id: item.id,
    name: item.name,
    slug: item.slug,
    primaryImage: item.primaryImage,
    otherImages: item.otherImages.slice(0, 1),
    accords: item.accords.slice(0, 6), // shown in the desktop quick view
    // `isDefault` is kept (only where it is set, to save space): it decides the card's price
    variants: item.variants.map((v) => ({
      id: v.id,
      unit: v.unit,
      size: v.size,
      price: v.price,
      ...(v.isDefault === true ? { isDefault: true } : {}),
    })),
    minPrice: item.minPrice,
    maxPrice: item.maxPrice,
    inStock: item.inStock,
    ...(item.isPreOrder ? { isPreOrder: true } : {}),
    averageRating: item.averageRating,
    reviewCount: item.reviewCount,
    discount: item.discount ?? null,
    brand: item.brand,
    gender: item.gender,
    category: item.category,
    families: item.families,
    longevity: item.longevity,
    projection: item.projection,
    // Bangla words only on Bangla pages (keeps English pages as small as before)
    ...(bangla && item.nameBn ? { nameBn: item.nameBn } : {}),
    ...(bangla && item.familiesBn?.length ? { familiesBn: item.familiesBn } : {}),
    ...(bangla && item.longevityBn ? { longevityBn: item.longevityBn } : {}),
    ...(bangla && item.projectionBn ? { projectionBn: item.projectionBn } : {}),
  };
}
