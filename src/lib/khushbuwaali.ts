// The Khushbuwaala scent guide and Khushbuwaala at Home: small helpers shared by the two pages and the
// entry buttons. While the services are not live, the backend answers only admins or a request carrying
// the preview key; opening any page once with ?preview=KEY keeps the key on this device.

const API = process.env.NEXT_PUBLIC_API_URL;
const PREVIEW = "kwPreviewKey";
const VISITOR = "kwVisitorId";
const TRY_LIST = "kwTryList";

const browser = () => typeof window !== "undefined";

/** Saves ?preview=KEY from the address (once) and returns the key on this device, if any. */
export function previewKey(): string {
  if (!browser()) return "";
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("preview");
    if (fromUrl && /^[a-f0-9]{16,64}$/i.test(fromUrl)) localStorage.setItem(PREVIEW, fromUrl);
    if (fromUrl === "off") localStorage.removeItem(PREVIEW);
    return localStorage.getItem(PREVIEW) ?? "";
  } catch {
    return "";
  }
}

/** A random id for this device, so a guest's chat can continue and be joined to the account later. */
export function visitorId(): string {
  if (!browser()) return "";
  try {
    let id = localStorage.getItem(VISITOR);
    if (!id || !/^[A-Za-z0-9_-]{16,64}$/.test(id)) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(VISITOR, id);
    }
    return id;
  } catch {
    return "";
  }
}

export class KwApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

/** The sign-in token and the preview key of this device, when there are any. */
export function kwHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const key = previewKey();
  if (key) headers["x-preview-key"] = key;
  const token = browser() ? localStorage.getItem("accessToken") : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/** Calls the backend with the sign-in token and the preview key; returns `data` or throws KwApiError. */
export async function kwApi<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers = kwHeaders();
  if (init.body !== undefined) headers["content-type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: init.method ?? "GET",
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new KwApiError("network", 0);
  }
  const json = (await res.json().catch(() => null)) as { data?: T; message?: string } | null;
  if (!res.ok) throw new KwApiError(json?.message || `HTTP ${res.status}`, res.status);
  return json?.data as T;
}

// ---------------------------------------------------------------- types (what the backend sends)

export type Word = { key: string; en: string; bn: string };
export type Reason = { en: string; bn: string };
export type PickCard = {
  id: string;
  slug: string;
  name: string;
  nameBn: string | null;
  image: string;
  minPrice: number;
  /** price = what is paid now (a running sale taken off), was = the normal price when on sale */
  sizes: { id: string; size: number; unit: string; price: number; was: number | null; isDefault: boolean }[];
  /** the size the guide recommended starting with, when it named one */
  startSize?: string | null;
  inStock: boolean;
  /** a ready gift set, not a single perfume */
  gift?: boolean;
  isPreOrder?: boolean;
  verified: boolean;
  inspiredBy: string | null;
  family: Word;
  accords: Word[];
  reasons: Reason[];
};
/** What the first screen says to a signed-in customer. */
export type GuideMe = { name: string | null; lastBought: string | null; orderOnTheWay: boolean };

export type BlogLink = { slug: string; title: string; titleBn?: string | null };
export type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  text: string;
  rating?: number | null;
  picks?: PickCard[];
  blogs?: BlogLink[];
};
export type KwConfig =
  | { open: false; name: string; nameBn?: string }
  | {
      open: true;
      preview: boolean;
      live: boolean;
      name: string;
      nameBn?: string;
      signedIn: boolean;
      products: number;
      verifiedProducts: number;
      homeVisit: boolean;
      vocab: { families: Word[]; occasions: Word[]; seasons: { key: string; bn: string }[] };
    };
export type HomeOptions =
  | { open: false; name: string; nameBn?: string }
  | {
      open: true;
      preview: boolean;
      name: string;
      nameBn?: string;
      fee: number;
      regularFee: number;
      feeNote: string;
      feeNoteBn?: string;
      maxTryItems: number;
      areas: string[];
      days: { date: string; weekday: number; slots: { slot: string; open: boolean }[] }[];
    };

// ---------------------------------------------------------------- the try list (scents to bring home)

export type TryItem = { slug: string; name: string };

export function readTryList(): TryItem[] {
  if (!browser()) return [];
  try {
    const raw = JSON.parse(localStorage.getItem(TRY_LIST) ?? "[]") as unknown;
    return Array.isArray(raw)
      ? raw.filter((x): x is TryItem => !!x && typeof x.slug === "string" && typeof x.name === "string").slice(0, 30)
      : [];
  } catch {
    return [];
  }
}

export function saveTryList(items: TryItem[]) {
  if (!browser()) return;
  try {
    localStorage.setItem(TRY_LIST, JSON.stringify(items.slice(0, 30)));
    window.dispatchEvent(new Event("kw-try-list"));
  } catch {
    /* storage full or blocked: the list just is not kept */
  }
}

export function toggleTry(item: TryItem): boolean {
  const list = readTryList();
  const has = list.some((x) => x.slug === item.slug);
  saveTryList(has ? list.filter((x) => x.slug !== item.slug) : [...list, item]);
  return !has;
}

/** The config, asked once per page view (the entry buttons on many pages share it). */
let configOnce: Promise<KwConfig | null> | null = null;
export function loadConfig(): Promise<KwConfig | null> {
  if (!configOnce) configOnce = kwApi<KwConfig>("/consultant/config").catch(() => null);
  return configOnce;
}

/** The service's name for the page language (the Bangla one when it is set). */
export const localName = (c: { name: string; nameBn?: string }, locale: string) => (locale === "bn" && c.nameBn ? c.nameBn : c.name);

/** The last choice in the area list: somewhere in the city that is not listed (the address says where). */
export const OTHER_AREA = "Other area in Dhaka city";

/** A visit time window like "17:00-19:00" in words: "5pm - 7pm", or in Bangla "বিকাল ৫টা - সন্ধ্যা ৭টা". */
export const slotWords = (slot: string, locale: string) => {
  const one = (hm: string) => {
    const [h, m] = hm.split(":").map(Number);
    const h12 = ((h + 11) % 12) + 1;
    if (locale !== "bn") return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
    const part = h < 5 ? "রাত" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
    const digits = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
    return `${part} ${digits(h12)}${m ? `:${digits(m).padStart(2, "০")}` : ""}টা`;
  };
  return `${one(slot.slice(0, 5))} - ${one(slot.slice(6))}`;
};
