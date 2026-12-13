// What the scent guide page and the doors to it (home page, product page, menu, thank-you page) share:
// opening the guide with a question or a product, reading the answer while it is written, and telling the
// backend what became of a recommendation.
import { useEffect, useState } from "react";
import { kwDataLayerPush } from "@/lib/Analytics/dataLayerGate";
import { kwApi, kwHeaders, KwApiError, loadConfig, visitorId, type ChatMessage } from "@/lib/khushbuwaali";

const START = "kwGuideStart";
const CHAT = "kwGuideChat";

// ---------------------------------------------------------------- opening the guide

/** What a door to the guide hands over: a question to send at once, the product page, or the quick questions. */
export type GuideStart = { ask?: string; product?: { slug: string; name: string }; quiz?: boolean };

/** Call on the click of a link to /ai. Kept on the device only, never in the address. */
export function rememberStart(start: GuideStart) {
  try {
    sessionStorage.setItem(START, JSON.stringify(start));
  } catch {
    /* storage blocked: the guide simply opens on its first screen */
  }
}

/** Whether something was handed over (without taking it). */
export function hasStart() {
  try {
    return !!sessionStorage.getItem(START);
  } catch {
    return false;
  }
}

export function takeStart(): GuideStart | null {
  try {
    const raw = sessionStorage.getItem(START);
    sessionStorage.removeItem(START);
    const s = raw ? (JSON.parse(raw) as GuideStart) : null;
    return s && typeof s === "object" ? s : null;
  } catch {
    return null;
  }
}

/** Whether the guide is open for this visitor (live, or a preview key on this device). */
export function useGuideOpen(when = true): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!when) return;
    let stop = false;
    loadConfig().then((c) => !stop && setOpen(!!c?.open));
    return () => {
      stop = true;
    };
  }, [when]);
  return open;
}

// ---------------------------------------------------------------- asking

export type ChatReply = {
  chatId: string | null;
  nudgeSignIn?: boolean;
  mustSignIn?: boolean;
  limitReached?: boolean;
  asks?: string[];
  messages: ChatMessage[];
};

/** Sends a question; `onText` gets the words so far while the answer is being written. */
export async function askGuide(body: Record<string, unknown>, onText: (text: string) => void): Promise<ChatReply> {
  let res: Response;
  try {
    res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/consultant/chat/stream`, {
      method: "POST",
      headers: { ...kwHeaders(), "content-type": "application/json" },
      body: JSON.stringify({ visitorId: visitorId(), ...body }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch {
    throw new KwApiError("network", 0);
  }
  if (!res.ok || !res.body) {
    const json = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new KwApiError(json?.message || `HTTP ${res.status}`, res.status);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  let done: ChatReply | null = null;
  const line = (raw: string) => {
    if (!raw.trim()) return;
    const data = JSON.parse(raw) as { text?: string; done?: ChatReply; error?: string };
    if (data.error) throw new KwApiError(data.error, 502);
    if (data.text !== undefined) onText(data.text);
    if (data.done) done = data.done;
  };
  try {
    for (;;) {
      const part = await reader.read();
      rest += decoder.decode(part.value, { stream: !part.done });
      const lines = rest.split("\n");
      rest = lines.pop() ?? "";
      lines.forEach(line);
      if (part.done) break;
    }
    line(rest);
  } catch (e) {
    if (e instanceof KwApiError) throw e;
    throw new KwApiError("stopped", -1); // the connection dropped in the middle
  }
  if (!done) throw new KwApiError("stopped", -1);
  return done;
}

// ---------------------------------------------------------------- what became of it

/** Remembers on this device that the guide was used, so an order placed later can be counted. */
export function rememberChat(chatId: string) {
  try {
    localStorage.setItem(CHAT, chatId);
  } catch {
    /* not kept */
  }
}

/** Whether this device already had a talk with the guide. */
export function hasTalked() {
  try {
    return !!localStorage.getItem(CHAT);
  } catch {
    return false;
  }
}

const quietly = (body: Record<string, unknown>) =>
  void kwApi("/consultant/track", { method: "POST", body: { visitorId: visitorId(), ...body } }).catch(() => undefined);

export function trackPick(kind: "open" | "cart", chatId: string | null, slug: string) {
  guideEvent(kind === "open" ? "open_product" : "add_to_cart", { product: slug });
  if (chatId) quietly({ kind, chatId, slug });
}

/** After an order is placed: counted only when this visitor used the guide. Never delays the checkout. */
export function trackGuideOrder(orderId: string | undefined) {
  if (!orderId || typeof window === "undefined") return;
  try {
    if (!localStorage.getItem(CHAT)) return;
  } catch {
    return;
  }
  quietly({ kind: "order", orderId });
}

/** One Tag Manager event for everything the guide does (no words the visitor typed, ever). */
export function guideEvent(action: "open" | "quiz_start" | "quiz_done" | "message" | "open_product" | "add_to_cart" | "checkout", more: Record<string, string | number> = {}) {
  kwDataLayerPush({ event: "scent_guide", guide_action: action, ...more });
}
