// Shop filter words in the page's language. The API sends each option's Bangla as labelBn/hintBn;
// collections (categories) get their Bangla name from the messages. Missing Bangla shows the English.
import type { Locale } from "./config"
import type { Messages } from "./messages/en"
import type { FacetOption } from "@/lib/discovery"

export const facetLabel = (option: Pick<FacetOption, "id" | "label" | "labelBn">, group: string, locale: Locale, t: Messages): string =>
  locale === "bn" ? option.labelBn || (group === "category" ? t.categoryNames[option.id] : undefined) || option.label : option.label

export const facetHint = (option: Pick<FacetOption, "hint" | "labelBn" | "hintBn">, locale: Locale): string | undefined =>
  locale === "bn" ? option.hintBn || (option.labelBn ? undefined : option.hint) : option.hint
