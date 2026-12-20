// Page titles and descriptions for search results.
// - A description is whole sentences only: never cut in the middle with "…".
// - Text in the other language (a Bangla description on an English page) is not used.
// - Lengths: titles up to 50 characters before the shop name, descriptions up to 160.
import { htmlToText } from "@/lib/text";
import type { Locale } from "@/i18n/config";

// before " | Khushbuwaala" (15 characters): about 65 in all, what Google shows on a phone
export const TITLE_MAX = 50;
export const DESCRIPTION_MAX = 160;

const BANGLA = /[\u0980-\u09FF]/g;
const LATIN = /[A-Za-z]/g;

/** Is most of the text written in this page's language? */
export function inPageLanguage(text: string, locale: Locale): boolean {
  const bn = text.match(BANGLA)?.length ?? 0;
  const latin = text.match(LATIN)?.length ?? 0;
  return locale === "bn" ? bn >= latin : bn <= latin * 0.2;
}

/** Whole sentences from the start of the text that fit in `max` characters ("" when even the first does not). */
export function leadSentences(input: unknown, max = DESCRIPTION_MAX): string {
  const text = htmlToText(input).replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= max && /[.!?।]$/.test(text)) return text;
  // sentence ends: . ! ? or the Bangla danda, followed by a space (not "e.g." inside a word)
  const ends = [...text.matchAll(/[.!?।](?=\s|$)/g)].map((m) => (m.index ?? 0) + 1);
  const fit = ends.filter((i) => i <= max).pop();
  return fit && fit >= 40 ? text.slice(0, fit).trim() : "";
}

/** A description for search results: the start of the page's own text when it fits as whole sentences,
 *  otherwise the fallback (which must itself be whole sentences). */
export function describe(text: unknown, fallback: string, locale: Locale, max = DESCRIPTION_MAX): string {
  const lead = leadSentences(text, max);
  return lead && inPageLanguage(lead, locale) ? lead : fallback;
}

/** The first title that fits; the last one is used even if long. */
export function fitTitle(options: string[], max = TITLE_MAX): string {
  const list = options.map((o) => o.replace(/\s+/g, " ").trim()).filter(Boolean);
  return list.find((o) => o.length <= max) ?? list[list.length - 1] ?? "";
}
