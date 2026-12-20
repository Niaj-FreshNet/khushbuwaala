// Every shop / collection page in one place: address, wording and which products it shows.
// One category per product, by what kind of product it is (KHUSHBUWAALA_CATEGORY_PLAN.md, 2026-12-19).
// `locked.category` uses the category's name in lowercase with dashes (the admin's
// "OUD ATTAR" is "oud-attar"). A page whose category has no products shows a friendly
// note instead of an empty grid and is kept out of search engines until products are added.
import type { ShopListingConfig } from "@/components/Modules/Shop/ShopListing";
import type { Locale } from "@/i18n/config";
import { getDict } from "@/i18n/server";
import { NOTE_PAGES } from "./scentPages";
import { NOTE_PAGES_BN } from "./scentPages.bn";

// A category and the note page of the same scent (oud attar and perfumes with oud notes) link to
// each other, so each keeps its own search term instead of competing for one.
const CATEGORY_NOTE: Partial<Record<string, string>> = {
  "oud-attar": "oud",
  "musk-attar": "musk",
  "floral-attar": "rose",
  "natural-attar": "vetiver",
  "oriental-attar": "incense",
};

export const collections = {
  shop: {
    basePath: "/shop",
    heading: "All perfumes & attars",
    intro:
      "Not sure what to pick? Tell us how you want to smell — fresh, sweet, woody, a touch of oud — and how long it should last. The filters do the rest.",
    title: "Buy Perfume Oil & Attar Online in Bangladesh",
    description:
      "Browse Khushbuwaala's full collection of perfume oils, attars and oud. Filter by scent family, notes, how long it lasts and budget. Delivery all over Bangladesh.",
  },
  "inspired-perfume-oil": {
    basePath: "/inspired-perfume-oil",
    heading: "Inspired perfume oils",
    intro:
      "Alcohol-free oils made in the style of well-known designer and niche perfumes. A few drops on the pulse points go a long way.",
    title: "Inspired Perfume Oil Price in Bangladesh",
    description:
      "Alcohol-free perfume oils inspired by popular designer and niche fragrances. Choose by scent, strength and budget at Khushbuwaala.",
    locked: { category: ["inspired-perfume-oil"] },
  },
  "oriental-attar": {
    basePath: "/oriental-attar",
    heading: "Arabian & oriental attar",
    intro:
      "Mukhallat, amber and bakhoor-style blends in the Arabian and Indian tradition: warm, rich and made to be noticed.",
    title: "Arabian Attar & Mukhallat in Bangladesh",
    description:
      "Arabian and oriental attars: mukhallat, amber and bakhoor-style blends. Alcohol-free, in several sizes, from Khushbuwaala.",
    locked: { category: ["oriental-attar"] },
  },
  "floral-attar": {
    basePath: "/floral-attar",
    heading: "Floral attar",
    intro: "Single-flower attars: kathgolap, hasna hena, lotus and several roses. Alcohol-free and soft on the skin.",
    title: "Floral Attar: Kathgolap, Hasna Hena, Rose",
    description:
      "Floral attars of kathgolap, hasna hena, lotus and rose. Alcohol-free flower oils in small sizes, with delivery across Bangladesh from Khushbuwaala.",
    locked: { category: ["floral-attar"] },
  },
  "musk-attar": {
    basePath: "/musk-attar",
    heading: "Musk attar",
    intro: "White musk and musk blended with rose, amber or fruit. Soft and close to the skin.",
    title: "Musk Attar Price in Bangladesh",
    description:
      "Musk attars such as Musk Al Tahara and Misk Rijali, and musk blended with rose or amber. Alcohol-free, in several sizes, from Khushbuwaala.",
    locked: { category: ["musk-attar"] },
  },
  "oud-attar": {
    basePath: "/oud-attar",
    heading: "Oud attar",
    intro:
      "Blended oud oils for people who love that deep, woody, slightly smoky character without the price of pure agarwood.",
    title: "Oud Attar Price in Bangladesh",
    description:
      "Blended oud attars with a deep, woody, smoky character. See the price of every size and order with cash on delivery across Bangladesh.",
    // "artificial-oud" was this category's id before 2026-12-19
    locked: { category: ["oud-attar", "artificial-oud"] },
  },
  "natural-attar": {
    basePath: "/natural-attar",
    heading: "Natural attar",
    intro: "Traditional attars such as ruh khus, distilled from natural materials only. Earthy, calm and close to the skin.",
    title: "Natural Attar & Ruh Khus in Bangladesh",
    description: "Traditional natural attars such as ruh khus, distilled from natural materials. Several sizes from Khushbuwaala.",
    // "natural-attar-oil" was this category's id before 2026-12-19
    locked: { category: ["natural-attar", "natural-attar-oil"] },
  },
  "brand-attar": {
    basePath: "/brand-attar",
    heading: "Brand attar",
    intro: "Attars and perfume oils in their maker's own sealed bottle.",
    title: "Brand Attar in the Maker's Sealed Bottle",
    description: "Original brand attars and perfume oils in the maker's sealed bottle, available from Khushbuwaala with delivery across Bangladesh.",
    locked: { category: ["brand-attar"] },
  },
  "brand-perfumes": {
    basePath: "/brand-perfumes",
    heading: "Brand perfumes",
    intro: "Spray perfumes from established fragrance houses, for when you want the original bottle.",
    title: "Brand Perfumes",
    description: "Spray perfumes from established fragrance houses, available from Khushbuwaala with delivery across Bangladesh.",
    locked: { category: ["arabian-perfumes", "designer-perfumes", "niche-perfumes", "brand-perfumes"] },
  },
  "arabian-perfumes": {
    basePath: "/arabian-perfumes",
    heading: "Arabian perfumes",
    intro: "Spray perfumes from Middle East houses such as Armaf, Rasasi, Khadlaj and Ahmed Al Maghribi.",
    title: "Arabian Perfume Price in Bangladesh",
    description: "Arabian spray perfumes from Armaf, Rasasi, Khadlaj and more, available from Khushbuwaala with delivery across Bangladesh.",
    locked: { category: ["arabian-perfumes"] },
  },
  "designer-perfumes": {
    basePath: "/designer-perfumes",
    heading: "Designer perfumes",
    intro: "Spray perfumes from the big fashion and fragrance houses.",
    title: "Designer Perfumes",
    description: "Designer spray perfumes available from Khushbuwaala with delivery across Bangladesh.",
    locked: { category: ["designer-perfumes"] },
  },
  "niche-perfumes": {
    basePath: "/niche-perfumes",
    heading: "Niche perfumes",
    intro: "Less common fragrances from smaller perfume houses.",
    title: "Niche Perfumes",
    description: "Niche perfumes from smaller fragrance houses at Khushbuwaala.",
    locked: { category: ["niche-perfumes"] },
  },
  "gifts-and-packages": {
    basePath: "/gifts-and-packages",
    heading: "Gift sets & combo packages",
    intro:
      "Several scents in one box. A good way to try different styles, or to gift someone whose taste you are still guessing.",
    title: "Perfume Gift Sets & Combo Packages",
    description:
      "Perfume oil gift sets and combo packages: several scents in one box, ready to gift. Order from Khushbuwaala with delivery across Bangladesh.",
    locked: { category: ["gifts-and-packages"] },
  },
  accessories: {
    basePath: "/accessories",
    heading: "Accessories",
    intro: "Attar bottles and other fragrance accessories.",
    title: "Perfume Accessories",
    description: "Fragrance accessories from Khushbuwaala.",
    // "perfume-oil-bottles" was this category's id before 2026-12-19
    locked: { category: ["accessories", "perfume-oil-bottles"] },
  },
  "womens-perfume": {
    basePath: "/womens-perfume",
    heading: "Perfumes for her",
    intro: "Scents made for women, together with the unisex ones that women wear just as well.",
    title: "Perfume Oils & Attar for Women",
    description:
      "Perfume oils and attars for women, including unisex favourites. Filter by floral, sweet, fresh or musky at Khushbuwaala.",
    locked: { gender: ["women"] },
  },
  "new-arrivals": {
    basePath: "/new-arrivals",
    heading: "New arrivals",
    intro: "The latest additions to our collection, newest first.",
    title: "New Arrivals",
    description: "The newest perfume oils and attars added to the Khushbuwaala collection.",
    defaultSort: "newest",
  },
} satisfies Record<string, ShopListingConfig>;

export type CollectionKey = keyof typeof collections;

/** A collection page's settings with its words in the page's language (Bangla from the messages). */
export function collectionFor(key: CollectionKey, locale: Locale): ShopListingConfig {
  const base: ShopListingConfig = collections[key];
  const dict = getDict(locale);
  const about = (dict.collectionAbout as Partial<Record<string, string>>)[key];
  const note = CATEGORY_NOTE[key];
  const noteHeading = note && (locale === "bn" ? NOTE_PAGES_BN[note]?.heading : undefined) || (note && NOTE_PAGES[note]?.heading);
  const extra = { locale, about, related: note && noteHeading ? [{ href: `/notes/${note}`, label: noteHeading }] : undefined };
  if (locale !== "bn") return { ...base, ...extra };
  const words = dict.collections[key];
  return { ...base, ...extra, heading: words.heading, intro: words.intro, title: words.title, description: words.description };
}
