# SEO changelog (20 December 2026)

All work is on the branch `seo` in three projects. Nothing is deployed or pushed. Deploy order: backend, then storefront, then admin (see MANUAL-TASKS.md).

| Project | Commits |
|---|---|
| Storefront | `1287ca7` phase 0 audit · `c40c608` + `d9453a4` phase 1 · `71f1a62` phases 2 and 3 · `18cd280` phase 4 · `8ad5ea5` phase 5 · this file and MANUAL-TASKS.md |
| Backend | `ad82756` sitemap fields (phase 1) · `3ced511` phase 2 · `88467ee` phases 3 and 5 together |
| Admin | `f504be3` phase 3 |

Two commits cover two phases: storefront `71f1a62` (structured data and on-page changes touch the same product page files) and backend `88467ee` (the SEO fields and the feed fixes share the product service).

How everything was checked: a production build of the storefront (`npm run build`) served with `next start`, reading the live shop's data through a read-only stand-in for the API (no writes to the live database). Pages were fetched with `curl` as Googlebot, which sees the HTML without running JavaScript. Typecheck and lint pass in all three projects, backend tests pass (285 of 285), and the admin production build passes.

---

## Phase 0: audit

`SEO-AUDIT.md`: every problem found, ranked, with file and fix.

## Phase 1: technical

**What changed**
- **Content in page order.** The `loading.tsx` files on home, shop, collection, product and blog pages made Next.js send "Loading..." placeholders first and the real page at the end of the file. They are removed on these pages; private pages (cart, checkout, account) keep theirs.
- **Truthful Bangla pairing.** A Bangla page is declared as a translation (hreflang) only where Bangla text really exists. 134 of 139 products have no Bangla description: their `/bn/product/...` page now points to the English page as canonical instead of claiming to be a translation.
- The root layout no longer hands the home page's canonical to every page that forgot its own (404 and account pages were telling Google they were the home page).
- **Sitemap from the database**: products with their photos, Bangla addresses only for translated products and posts, no empty or thin pages (collections with no products, scent and note pages under 4 products are left out).
- Sorted views (`?sort=price`) are `noindex, follow` with the canonical on the plain page; filtered views were already. Shop search URLs (`?q=`) are disallowed in robots.txt, along with private pages (review, password, email-verification links) in both languages.
- Private pages (account, orders, invoices) are `noindex`.
- The Bangla font is no longer preloaded on every page (it loaded on English pages too).
- Backend: the sitemap route says which products have Bangla text and gives each product's photo; the home "All oud" row default links straight to `/oud-attar` (it went through a redirect).

**Observed in the raw HTML**
- Home (en, bn): 0 "Loading..." placeholders, H1 present, canonical and hreflang correct.
- `/oud-attar` and `/bn/oud-attar`: canonical and en/bn/x-default hreflang correct, CollectionPage data present, 0 placeholders.
- `/product/hawas-ice` (translated): en/bn pair. `/product/mukhallat-al-oud` and `/bn/product/mukhallat-al-oud` (not translated): canonical to English, no hreflang.
- Blog post en and bn: canonical and pair correct.
- `/shop?sort=price`: `noindex, follow`, canonical `/shop`. `/product/does-not-exist`: 404, `noindex`, no canonical. `/my-account`: `noindex, nofollow`.
- Sitemap: 265 addresses at first (270 in the last build): 144 product addresses of which 5 Bangla, 142 product photos, 30 English scent and note pages.

**Not done or not measured**
- Core Web Vitals were not measured on the live site (only local builds). Expected effect: faster first paint of real content; collection pages now wait for the server (a few hundred milliseconds) instead of showing a skeleton.

## Phase 2: structured data

**What changed**
- One site graph on every page: **WebSite** (with a working search box: `/shop?q=…`) and **Organization** (logo, address, phone, email, social profiles, founded 2020).
- **Store** (the Dhaka showroom: address, map, phone, hours every day 10:00 to 22:00 as the Stores page says) on the home and Stores pages. The Stores page's old data used `next/head` and never reached the HTML.
- **Product**: canonical address, price range in BDT, availability (pre-order when the product is set to show stock and has none), condition, seller linked to the Organization. **Inspired oils** are named "Inspired by X" with brand **Khushbuwaala** (before: brand "Versace", "Tom Ford" …).
- **Ratings only from real, published reviews**: `aggregateRating` and up to 5 `review` entries from the product's published reviews; a review signed with the shop's own name is left out. The backend's product cards also counted unpublished reviews in their stars; fixed.
- **BreadcrumbList** is written by the server (before, a script added it after load, so it was not in the HTML).
- **FAQPage** only where questions are shown on the page (product questions and category questions the owner writes; blog posts already had it).
- Removed: two copies of SiteNavigationElement and an invalid ShoppingCart block on the cart.

**Observed**
- Every JSON-LD block on 13 pages (home en/bn, shop, a category en/bn, a note page, four products, blog list, a blog post, Stores) parses as valid JSON. Products have name, image, offers with BDT and brand; every breadcrumb item has name, address and position.
- `/product/dior-sauvage`: `"name": "Inspired by Dior Sauvage"`, `"brand": "Khushbuwaala"`, AggregateOffer ৳240 to ৳19,180, 8 sizes, InStock.
- `/product/super-combo-perfume-oil-set`: AggregateRating 4.6 from 9 published reviews, 5 reviews with author, date, rating and text.
- Home and Stores: Store with address and hours.

**Not done**
- Not run through Google's Rich Results Test (it needs a public address): do it after deploy (MANUAL-TASKS.md, step 2).
- Ratings show only on the 4 products that have published reviews.

## Phase 3: on-page

**What changed**
- **Titles and descriptions** from templates, within limits (titles up to 50 characters before " | Khushbuwaala", descriptions up to 160), whole sentences only (no more cuts with "…"), and never text in the other language (an English page no longer shows a Bangla description).
- **Inspired oils, everywhere**: title "Inspired by X – Perfume Oil …", description "A Khushbuwaala perfume oil inspired by X, not the original brand's product.", a visible line under the product name, and the structured data. If the owner's own title does not say "inspired", the template is used instead.
- **Default site title** no longer says "Authentic Fragrances" (inspired oils are not the original brands).
- **One visible H1 per page**: the home H1 was hidden (screen readers only); it is now a visible line under the banners.
- **Visible breadcrumbs** on category pages (they were on product pages already).
- **Alt text**: the main product photo is described ("Dior Sauvage: perfume oil bottle from Khushbuwaala", or the owner's text); other photos "photo 2 of 4"; thumbnails are marked decorative (their buttons have labels); home category pictures carry the category name.
- **Reviews and closed product tabs are in the HTML** (before, reviews loaded in the browser only; closed tabs are now hidden sections Google can still read).
- **Internal links**: "Read more on our blog" on product pages (posts that mention the product).
- **Unchecked claims removed** from page copy: "long-lasting", "lasts all day", "longevity" in category, scent and note texts (English and Bangla), and the fallback text shown when a product has no description.
- **Owner-editable SEO** (backend and admin):
  - Backend: `seo` on Product (photo description en/bn, questions en/bn) and on Category (title, description, intro, longer text, questions, each en/bn), routes `PATCH /api/seo/product/:id`, `PATCH /api/seo/category/:id`, `GET /api/seo/product/:id/suggest` (admins only, validated, plain text only).
  - Admin: product editor "Google extras" box; Categories "Page text" dialog; the "Auto-Generate" button is now "Suggest" and writes honest text (before: "Buy authentic X by Dior. Long-lasting …" and keywords like "best designer perfume").
  - Storefront: shows the owner's category text and questions on the category page and the product questions under the product.

**Observed**
- `/product/hawas-ice`: title "Inspired by Hawas Ice – Perfume Oil | Khushbuwaala" ("Price in Bangladesh" is added only when the name is short enough to keep the title within what phones show), description starts "A Khushbuwaala perfume oil inspired by Hawas Ice, not the original brand's product.", the inspired line is in the HTML.
- `/bn/product/dior-sauvage`: Bangla title "Dior Sauvage ইন্সপায়ার্ড পারফিউম অয়েল" and Bangla description, no English text.
- Home: H1 "Khushbuwaala: perfume oils, attar and oud in Bangladesh"; category pictures have alt text (the 2 images left without alt are customer avatars next to their names, decorative on purpose).
- `/oud-attar`: visible breadcrumb navigation, preview picture.
- No "Loading..." on any checked page.

**Not done**
- The admin boxes were clicked through on a local copy on 23 December (see Second pass). After deploy, save one question on one product and see it on the shop within five minutes.
- 53 inspired oils still have descriptions that do not say "inspired by" in the owner's own words; the page adds the line, but the text itself is yours to fix (list in MANUAL-TASKS.md).

## Phase 4: content

**What changed**
- `SEO-KEYWORDS.md`: one main term per page in English, Bangla and Banglish, terms for the 9 blog posts, rules, and five post ideas.
- **Category titles carry their term**: "Oud Attar Price in Bangladesh", "Musk Attar Price in Bangladesh", "Inspired Perfume Oil Price in Bangladesh", "Arabian Attar & Mukhallat in Bangladesh", "Buy Perfume Oil & Attar Online in Bangladesh" and the Bangla equivalents ("উদ আতরের দাম বাংলাদেশে" …).
- **Copy that named products the shop does not stock is corrected**: bokul (no bokul attar), "kasturi grades" (none), Lattafa (no Lattafa perfumes), Al Haramain, Ajmal and Swiss Arabian on the Brand attar page (it has no products), roll-ons (none).
- **A short factual text under the products** of seven main categories (inspired, oriental, floral, musk, oud, natural, gift sets), in English and natural Bangla: what this kind of product is and how to choose. No notes or lasting times for any product. The owner's own text from the admin replaces it.
- **No competing pages**: note pages are titled "Perfumes with Oud Notes" so the category keeps "Oud attar"; each links to the other ("See also").

**Observed**
- `/oud-attar`: title "Oud Attar Price in Bangladesh | Khushbuwaala", the category text in the HTML, "See also: Oud perfumes & attars".
- `/bn/oud-attar`: "উদ আতরের দাম বাংলাদেশে | খুশবুওয়ালা", Bangla text, "আরও দেখুন: উদের পারফিউম ও আতর".
- `/notes/oud`: "Perfumes with Oud Notes in Bangladesh | Khushbuwaala", "See also: Oud attar".

**Not done**
- Search volumes were not measured (no keyword tool). Check Search Console after a few weeks and adjust.
- Thin product pages (8 short descriptions) need your words; I added no product text.

## Phase 5: other platforms

**What changed**
- **Link previews (Open Graph, Twitter)** checked on home, shop, category, note, product (en and bn), blog list, blog post, Stores, Contact and About. Stores, About and the blog list had no preview picture (a page's own preview settings replace the site default entirely); they now have one. Category pages use their first product's photo.
- **Google Merchant Center and Meta catalogue feed** (backend `/api/products/google-shopping-feed.xml`): inspired oils titled "Inspired by X – Perfume Oil 6ml" with brand Khushbuwaala and the "not the original brand's product" line first in the description; Google category 479 (Perfume & Cologne) when empty or invalid; product type from the shop category.
- **IndexNow** (Bing, Yandex, and through Bing, ChatGPT search and Copilot): the backend announces a product or blog post when it is published or changed (English and, when translated, Bangla address), batched every 30 seconds, production only, never blocking a save. Key file in the storefront's `public/`.
- **AI crawlers**: all allowed, as the owner chose on 23 December 2026; robots.txt already did this, so nothing changed.

**Observed**
- Every checked page has og:title, og:description, og:image, og:url, og:locale (en_US or bn_BD) and a large Twitter card.
- The key file answers at `/af18278e53eb8d8554abf796b0637489.txt`.
- Feed and IndexNow rules are covered by backend tests (feed title, category and description; IndexNow body and addresses); the feed itself was not fetched end to end because the backend needs the live database to run.

**Not done**
- Product previews are type "website": Next.js has no "product" preview type. Facebook and Instagram product data come from the catalogue feed instead.

## Second pass (23 December 2026)

**Faster pages.** Every English page downloaded a 188 KB Bangla font just for the Taka sign, the "বাংলা" button and one word in the search hint. Those now come from a 4 KB font. A page with real Bangla text on it (a review, for example) still loads the full font. The blog cover is also asked for first.

Main picture time on a simulated slow phone, old code against new on the same computer, trackers blocked, middle of 2 runs:

| Page | Before | After |
|---|---|---|
| Category (/oud-attar) | 5.5 s | 4.1 s |
| Product (measured before the last two small changes) | 6.0 s | 5.1 s |
| Blog post | 4.7 s | 3.6 s |
| Home (measured before the last two small changes) | 5.7 s | 6.0 s (no gain: it shows a Bangla review, so it needs the full font) |

Google calls 2.5 s good, so there is more to gain. Real visitor figures appear in Search Console after deploy.

**42 Bangla product pages for Google instead of 5.** 42 products have their main description written in Bangla. Their /bn pages were wrongly treated as untranslated; they are now in the sitemap and paired with the English page (backend and storefront use the same rule).

**Admin faults found by clicking through the new boxes** (local copy, fake data, nothing saved to the shop):
- The admin loaded only 10 of the 16 categories, so "Inspired perfume oil" and five others were missing from the product form and the Categories page. Fixed. This fault is on the live admin until you deploy.
- "Suggest" wrote a title without "inspired by" when the category was not known. It now asks for the category instead.
- Checked and working: photo text, questions, half-filled questions refused, HTML removed, category page text in both languages, phone width.

**Checked again:** backend 286 of 286 tests; typecheck and lint in all three; storefront and admin production builds; 18 addresses in raw HTML, all structured data valid, sitemap 311 addresses.

**Known, not changed:** the product form's material and scent-family lists have the same limit (10 of 12 and 10 of 70 shown).

## Live (23 December 2026)

- Deployed: backend 3f42a94, shop fe50527 then 6868d52, admin fd85b17.
- **Four old addresses Google still asked for** now redirect (301-type) to the product: /product/dunescape-by-armaf, /product/endless-by-ahmed-al-maghribi, /product/shiyaaka-sky-by-khadlaj and /inspired-perfume-oil/<product>.
- **Real main heading (h1)** on the five policy pages and order tracking.
- Checked on the live shop: 311 sitemap addresses, add to cart, cart and checkout page (no order placed), tracking events for product view, add to cart and cart view. The checkout event fires on the checkout button and was not pressed.
- **Problem found:** after reading the new feed Google marked Dior Sauvage (8 sizes) "Counterfeit". See MANUAL-TASKS.md.

## Safety checks (all phases)

- **No address changed.** Four redirects were added for addresses that had already stopped working. Old `/artificial-oud` and `/natural-attar-oil` addresses keep their existing redirects.
- **Cart, checkout, order tracking, GTM and pixel events**: no file in checkout, order, tracking or analytics code was changed. In the final build `/cart`, `/checkout`, `/bn/checkout` and `/track-order` answer 200 with the GTM container; cart and checkout are `noindex`. The only cart change is the removal of an invalid structured-data block.
- No hidden text for search engines only, no keyword lists, no doorway pages. Closed product tabs are hidden sections that visitors open with one tap (the same text they see).
- Hosting and DNS settings and the live database were not touched.

## Trade-offs to know

- Without `loading.tsx`, a click on a collection page waits for the server's answer instead of showing a skeleton at once. Home, product and blog pages are pre-built, so nothing changes there.
- Bangla product pages now count only when written. Until you write Bangla descriptions, Bangla searches for product names land on the English page.
