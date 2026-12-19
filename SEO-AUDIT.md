# Khushbuwaala SEO audit (20 December 2026)

What was checked: the code of all three projects (storefront, backend, admin) and the live site as Google's crawler receives it, without JavaScript (`curl` with the Googlebot user agent), plus the public product API for all 139 published products.

Each item says what is wrong, why it costs traffic or sales, the file involved and the fix. Items are ranked by impact: **High** = costs rankings or clicks on many pages today, **Medium** = real but smaller or limited to some pages, **Low** = polish.

## How the 7 issues seen from outside on 20 Dec held up

| # | Report | Confirmed in code? |
|---|---|---|
| 1 | "Loading..." placeholders, products load client-side | **Partly.** Product lists *are* rendered on the server, but every main page has a `loading.tsx` file. Next.js then sends the placeholder first (266 "Loading..." on the home page) and puts the real content at the end of the file in a hidden block that JavaScript swaps in. Crawlers that do not run JavaScript, and anyone reading the HTML in order, see placeholders first. **Product reviews really are client-side only** (fetched in the browser). |
| 2 | Homepage has no H1 | **Partly.** There is an H1, but it is hidden (`sr-only`). Google accepts it, but it sits inside the streamed block (see 1). |
| 3 | Product descriptions cut mid-sentence; English product URL showed Bangla | **Confirmed (cut).** `toSummary()` cuts at 155 characters and adds "…". **Language mix confirmed the other way round:** 134 of 139 products have no Bangla text, yet their `/bn/product/...` page claims (via hreflang and sitemap) to be a Bangla version while showing the English description. That is an untruthful hreflang. |
| 4 | No breadcrumbs or FAQ on product pages; reviews not in HTML | **Partly.** Visible breadcrumbs exist, but their BreadcrumbList JSON-LD is added by a script after the page loads, so it is not in the HTML. No product FAQ exists (no data for one). Reviews: confirmed, client-side only. |
| 5 | Thumbnail alt text "thumbnail 1" | **Confirmed.** `ProductGallery.tsx` writes "<name> thumbnail 1". |
| 6 | "All oud" link goes to /artificial-oud | **Confirmed.** The home row link comes from the backend default settings (`storefront.settings.ts`), and a 308 redirect then sends it to /oud-attar. An internal link through a redirect wastes crawl and link value. |
| 7 | JSON-LD could not be confirmed | **It exists but has errors.** Product, CollectionPage, BlogPosting, FAQPage (blog), WebSite, Organization are in the HTML. Problems: inspired products send the original house as `brand` (e.g. "Versace"), BreadcrumbList on product pages is missing from the HTML, the WebSite search box points at a URL that ignores the query word, two SiteNavigationElement blocks repeat, no LocalBusiness. |

## Ranked problem list

### High

**H1. Main content is placed after placeholders in the HTML (all main page types).**
Files: `src/app/[lang]/(StoreFront)/(Home)/loading.tsx`, `shop/loading.tsx` and the ten collection `*/loading.tsx`, `product/[slug]/loading.tsx`, `blog/(list)/loading.tsx`.
Effect: home page HTML is 954 KB, of which a full skeleton comes first and the real page sits in a hidden `<div hidden id="S:0">` at byte 175,000+. Google renders JavaScript and copes, Bing and AI crawlers often do not; link previews and some crawlers read the first part only.
Fix: remove `loading.tsx` from indexable routes so the server sends the finished page in order. Cart, checkout, account and other private pages keep theirs. Product and home pages are pre-built, so customers will not notice; collection pages are built per request and take a few hundred milliseconds to answer when clicked.

**H2. Inspired products are presented as the original brand to search engines.**
60 products are in INSPIRED PERFUME OIL. Their names are the original perfume's name ("Versace Eros", "Rose Exposed") and 53 of them have the original house in the `brand` field (e.g. "Versace", "Tom Ford", "Nasomatto"). 53 descriptions never say "inspired by".
Files: `src/app/[lang]/(StoreFront)/product/[slug]/page.tsx` (JSON-LD `brand`, title, description), `ProductDetailsUI.server.tsx` (the visible name), admin `products/[id]/page.tsx` (the "Auto-generate SEO" button writes "Buy authentic <name> by <brand>. Long-lasting ...").
Effect: risk of trademark complaints and Google Merchant/Shopping policy problems ("counterfeit" policy), and it breaks the shop's own rule. The Google feed already handles this (`feedBrand` sends "Khushbuwaala"); the product page does not.
Fix: for inspired products, JSON-LD brand = Khushbuwaala, title = "Inspired by <name> – Perfume Oil …", description starts with "A Khushbuwaala perfume oil inspired by <name>", a visible line under the H1 "Inspired by <name>. A Khushbuwaala perfume oil, not the original." Rewrite the admin SEO generator so it never says "authentic", "by <brand>" for inspired products, or "long-lasting". Add an optional "Inspired by" field so the owner can name the original precisely.

**H3. Bangla product pages that are not translated claim to be Bangla (hreflang not truthful).**
134 of 139 products have no Bangla description. Their `/bn/product/...` pages are listed in the sitemap and paired with hreflang `bn`, but the description is English.
Files: `product/[slug]/page.tsx` (`languageAlternates`), `src/app/sitemap.ts`.
Effect: Google may treat the pairs as duplicates or ignore the hreflang set; Bangla searchers get English text.
Fix: a product counts as translated only when it has a Bangla description. Untranslated `/bn/product/...` pages set their canonical to the English page and drop hreflang (the site already does this for English-only pages like policies), and the sitemap lists only translated Bangla product pages. The 134 products go on the owner's to-fill list.

**H4. Product reviews are not in the HTML.**
File: `src/components/Modules/Product/ProductAccordion.tsx` (fetches reviews in the browser with `useGetProductReviewsQuery`).
Effect: review text, which is unique content and long-tail keywords, is invisible without JavaScript. Only 4 products have published reviews today (13 reviews), so the size of the problem grows with every review.
Fix: the product API already returns published reviews with the product. Pass them to the accordion so the first render already contains them; the browser query keeps refreshing them.

**H5. Product meta descriptions are cut mid-sentence and start with filler.**
File: `src/lib/text.ts` (`toSummary`), `product/[slug]/page.tsx`.
Effect: lower click-through from Google; every description ends with "…". Only 3 products have their own meta description.
Fix: a description builder that ends on a full sentence within 155 characters, and falls back to a template with real facts (category, sizes, price from ৳x, cash on delivery) when the first sentence is too long or too short. For inspired products it says "inspired by".

### Medium

**M1. Product page BreadcrumbList JSON-LD missing from HTML.** `src/components/Shared/Breadcrumbs.tsx` injects it with `next/script` `afterInteractive`. Fix: render a plain `<script type="application/ld+json">` on the server. Also drop the microdata duplicate.

**M2. 404 pages declare the home page as canonical.** `/product/does-not-exist` answers 404 (good) but carries `canonical=https://khushbuwaala.com` and home-page hreflang, inherited from the root layout. Fix: the not-found branch and `not-found.tsx` clear `alternates`.

**M3. Sitemap lists pages that tell Google not to index them.** `src/app/sitemap.ts` lists every scent and note landing page, but pages with fewer than 4 products mark themselves `noindex`. Also Bangla product pages without Bangla (H3). Fix: build the sitemap from the same counts the pages use; list only indexable pages. Add `lastModified` from the data where it exists.

**M4. "All oud" home link points at the old /artificial-oud address.** `khushbuwaala-backend/src/modules/Storefront/storefront.settings.ts` default home rows (`href: '/artificial-oud'`, `category=artificial-oud`); the live settings may hold the same value. Fix: the storefront maps old category addresses to the new ones before drawing any home-row link (works for saved settings too), and the backend default is corrected.

**M5. WebSite search box points to `/shop?q=` but structured data and layout can be tidier.** The layout's WebSite JSON-LD uses the old generic description ("exquisite collection of premium perfumes … Authentic quality"), two `SiteNavigationElement` blocks repeat on every page (layout and Navbar), and Organization has no `LocalBusiness` for the Banasree showroom. Fix: one `@graph` with WebSite (with SearchAction), Organization and a `Store` (LocalBusiness) for the showroom using only facts on the Stores page; remove SiteNavigationElement (Google ignores it).

**M6. Category and scent pages have no share picture; home has no og:type.** og:image is missing on all collection, scent, note, blog list and about pages. Fix: a default share image on every page, and the first product's picture on collection pages.

**M7. No per-category SEO fields.** Category titles, descriptions and intros are hard-coded in `src/config/collections.ts`; the `Category` model has no SEO fields, so the owner cannot change them without code. Products have meta title/description but no image alt text, FAQ or "inspired by" field.
Fix: add `seo` fields to Category (title, description, intro, FAQ, in English and Bangla) and to Product (image alt text, FAQ, inspired by), editable in admin; the storefront uses them when set and falls back to today's text.

**M8. Category intros make longevity claims the data does not back.** `collections.ts` says "long-lasting" for musk and oriental attar pages ("Alcohol-free and long-lasting"). No product has an owner-tested longevity (`scent review` project). Fix: remove the claims.

**M9. Image alt text.** Gallery thumbnails "Mukhallat Al Oud thumbnail 1"; the footer logo "Khushbuwaala - Premium Perfumes"; 8 images on the home page have empty alt (some are decorative and correct). Fix: descriptive alt from the product name, category and size ("Mukhallat Al Oud oud attar, bottle photo 2"), with an admin override.

**M10. Internal links are thin between page types.** Product pages link to their category and to similar scents, but not to the scent family / note landing pages or to blog posts that mention them (the backend has `/blogs/for-product/:slug`, unused on the product page). Note and family pages do not link to each other or to the blog. Fix: on product pages, link each main family and note that has a landing page, and show posts that feature the product; on landing pages, add a short "related" row.

**M11. Google Merchant feed: category values and titles.** `khushbuwaala-backend/src/modules/Product/product.service.ts`: `google_product_category` falls back to the shop's own category name ("OUD ATTAR"), which is not a Google category; inspired titles are the original's name only. Fix: use Google's "Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne" (id 479) when the field is empty or not a Google value; titles "Inspired by <name> – Perfume Oil 6 ml" for inspired products; product type from our category. Same feed works for Meta.

**M12. Filter, sort and search URLs.** Already handled well: filtered and searched views are `noindex, follow` with a canonical to the plain page. Gap: `?sort=` and unknown parameters keep `index` with a canonical to the plain page; that is acceptable, but `?variant=` links from the feed land on indexable pages with a canonical too (fine). Small fix: also `noindex` sorted views so Google stops crawling them, and block `?q=` search results in robots.txt.

### Low

**L1. Home page HTML is 954 KB** (753 resized-image addresses, a 252 KB data payload). Removing the skeleton (H1) cuts a large part. The header logo is preloaded on every page (small).

**L2. Fonts.** Three font files are preloaded on English pages, including Noto Serif Bengali (used only for the Taka sign). Fix: stop preloading the Bengali serif on English pages.

**L3. Product og:type is "website".** Facebook and WhatsApp previews would be richer with `product:price:amount` / `product:price:currency` tags. Fix in Phase 5.

**L4. Product page title template.** "Mukhallat Al Oud – Oud Attar Price in Bangladesh | Khushbuwaala" is good for non-inspired products; titles over 60 characters are cut in results. Fix: keep within 60 where possible by dropping the site name first.

**L5. No IndexNow.** Bing and Yandex learn about changes only by crawling. Fix: a key file on the site and a backend call when a product or blog post is saved.

**L6. `rel="prev"/"next"`.** Present on paged collections; Google ignores them now but they do no harm.

**L7. About page H1 is a full sentence** ("We have spent more than eight years around fragrance…"). Fine for people; leave it.

## Product data the owner needs to fill (details in MANUAL-TASKS.md)

- 134 products without a Bangla description (only 5 have one).
- 136 products without their own meta description (the template covers them).
- 53 inspired products whose brand field is the original house: set an "Inspired by" value and set brand to Khushbuwaala.
- 8 products with very short descriptions (under 40 words): mysore-bakhoor, mukhallat-honey, red-rose, chocolate-vanilla, shamamatul-amber, silver-crown-crystal-attar-bottle, yb-wulong-cha, yb-pour-homme.
- 3 products with a single photo.
- 2 products without gender.
- Scent notes: the database has notes for 134 products, but the owner's scent review found many were filled carelessly. Nothing new is invented here; the site shows only what is stored.
- Reviews: only 4 products have published reviews (13 in total). Ratings are shown only where real reviews exist.

## What is already good (keep)

Server-built product lists; per-language canonicals and hreflang on translated pages; `noindex` on filtered views and thin landing pages; 308 redirects for renamed categories; product pages pre-built for every product; blog posts with BlogPosting, BreadcrumbList and FAQPage; a Google feed with correct "inspired" brand handling and pre-order availability; robots.txt keeping private pages out in both languages.
