// schema.org data for search engines, in one place. Rules:
// - only facts the site itself shows (address, phone and hours are on the Stores page);
// - ratings and reviews only from real, published reviews stored in the database;
// - an inspired product is Khushbuwaala's own perfume oil: its brand is Khushbuwaala and its
//   name says "inspired by", never the original house.
import { siteConfig } from "@/config/site";
import { localizePath, type Locale } from "@/i18n/config";

const BASE = siteConfig.url;
export const ORG_ID = `${BASE}/#organization`;
export const WEBSITE_ID = `${BASE}/#website`;
export const STORE_ID = `${BASE}/stores#showroom`;

/** JSON for a <script type="application/ld+json">, safe inside HTML. */
export const ldJson = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");

export const pageUrl = (path: string, locale: Locale): string => {
  const p = localizePath(path, locale);
  return `${BASE}${p === "/" ? "" : p}`;
};

const ADDRESS = {
  "@type": "PostalAddress",
  streetAddress: "Shop-G/138, Eastern Banabithi Shopping Complex, South Banasree",
  addressLocality: "Khilgaon, Dhaka",
  addressRegion: "Dhaka",
  postalCode: "1219",
  addressCountry: "BD",
};

export const SOCIAL_PROFILES = [
  "https://facebook.com/khushbuwaala",
  "https://www.instagram.com/khushbuwaala_perfumes",
  "https://www.youtube.com/@khushbuwaala_perfumes",
];

/** On every page: the website (with the shop search) and the business behind it. */
export function siteGraph(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: siteConfig.name,
        alternateName: "খুশবুওয়ালা",
        url: BASE,
        inLanguage: ["en", "bn"],
        publisher: { "@id": ORG_ID },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${pageUrl("/shop", locale)}?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: siteConfig.name,
        alternateName: "খুশবুওয়ালা",
        url: BASE,
        logo: { "@type": "ImageObject", url: `${BASE}/images/khushbuwaala.webp` },
        description: "Perfume oils, Arabian attars and oud from Dhaka, Bangladesh. Khushbuwaala since 2020.",
        foundingDate: "2020",
        email: "khushbuwaala@gmail.com",
        telephone: siteConfig.contact.phone,
        address: ADDRESS,
        contactPoint: {
          "@type": "ContactPoint",
          telephone: siteConfig.contact.phone,
          contactType: "customer service",
          email: "khushbuwaala@gmail.com",
          areaServed: "BD",
          availableLanguage: ["English", "Bengali"],
        },
        sameAs: SOCIAL_PROFILES,
      },
    ],
  };
}

/** The Dhaka showroom (home page, Stores and Contact). Hours as shown on the Stores page. */
export function storeLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": STORE_ID,
    name: "Khushbuwaala Flagship Showroom",
    parentOrganization: { "@id": ORG_ID },
    url: `${BASE}/stores`,
    image: `${BASE}/images/khushbuwaala.webp`,
    telephone: siteConfig.contact.phone,
    email: "khushbuwaala@gmail.com",
    address: ADDRESS,
    hasMap: "https://maps.app.goo.gl/kEXvaRHQ46CbRh7f7",
    areaServed: { "@type": "Country", name: "Bangladesh" },
    currenciesAccepted: "BDT",
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "10:00",
        closes: "22:00",
      },
    ],
    sameAs: SOCIAL_PROFILES,
  };
}

export type Crumb = { name: string; href: string };

/** BreadcrumbList for the trail shown at the top of a page (last item = the page itself). */
export function breadcrumbLd(items: Crumb[], locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: pageUrl(item.href, locale),
    })),
  };
}

/** FAQPage, only for questions and answers shown on the page. */
export function faqLd(faqs: { question: string; answer: string }[]) {
  const list = faqs.filter((f) => f.question.trim() && f.answer.trim());
  if (!list.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: list.map((f) => ({
      "@type": "Question",
      name: f.question.trim(),
      acceptedAnswer: { "@type": "Answer", text: f.answer.trim() },
    })),
  };
}
