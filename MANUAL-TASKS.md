# What you need to do yourself (SEO, 20 December 2026)

The code changes are ready on the `seo` branch of the storefront, backend and admin. Nothing is live until you deploy. Everything below needs your accounts, your decisions or your knowledge of the products, so I could not do it.

The list is in the order I would do it.

---

## 1. Deploy (in this order)

1. **Backend** (branch `seo`). Run `npx prisma generate` as part of the build, as usual. No `db push` is needed: the new SEO fields live inside existing products and categories.
2. **Storefront** (branch `seo`), soon after the backend. It needs the backend's new sitemap fields and the category text route.
3. **Admin** (branch `seo`). The new "Google extras" and "Page text" boxes only save once the backend is live.

**IndexNow (Bing) starts by itself** once the backend runs in production: every time you publish or change a product or blog post, it tells Bing and Yandex. It proves the site is yours with the key file `https://khushbuwaala.com/af18278e53eb8d8554abf796b0637489.txt`, which arrives with the storefront. If the backend goes live hours before the storefront, the first few notices are refused and only logged; nothing breaks. To switch it off, put `INDEXNOW_ENABLED=0` in the backend `.env`.

After deploying, open these and check they look right:
- https://khushbuwaala.com/sitemap.xml (about 311 addresses)
- https://khushbuwaala.com/robots.txt
- https://khushbuwaala.com/product/dior-sauvage (the title says "Inspired by Dior Sauvage")
- https://khushbuwaala.com/af18278e53eb8d8554abf796b0637489.txt (shows the key)
- `https://<your backend address>/api/products/google-shopping-feed.xml` (product titles of inspired oils start with "Inspired by", brand Khushbuwaala)

## 2. Google Search Console (about 20 minutes, then once a week)

1. Go to https://search.google.com/search-console and add the property **khushbuwaala.com** as a *Domain* property if you have not already. Google asks you to add a TXT record at Hostever: that is a DNS change, so do it yourself or skip it and use a *URL prefix* property `https://khushbuwaala.com/` with the HTML tag or Google Analytics method.
2. **Sitemaps** → add `https://khushbuwaala.com/sitemap.xml` → Submit.
3. **URL inspection** → paste `https://khushbuwaala.com/` → *Request indexing*. Do the same for `/oud-attar`, `/inspired-perfume-oil`, `/musk-attar` and two or three best-selling products.
4. After deploy, open **Enhancements / Shopping** reports (Product snippets, Merchant listings, Breadcrumbs, FAQ) over the next two weeks. Errors there mean something to fix; warnings such as "missing review" are normal for products with no reviews.
5. Once a week: **Performance → Search results**. Click a page, then *Queries*, and compare with SEO-KEYWORDS.md. If a page is found for a term another page owns, tell me or adjust the titles.
6. Test a page's rich result data any time at https://search.google.com/test/rich-results.

## 3. Bing Webmaster Tools (10 minutes)

1. Go to https://www.bing.com/webmasters and sign in. Choose **Import from Google Search Console**: it copies the site and sitemap in one step.
2. If you add it by hand instead: add `https://khushbuwaala.com`, verify, then **Sitemaps** → `https://khushbuwaala.com/sitemap.xml`.
3. Under **IndexNow** you will see the notices the backend sends once it is live. Nothing to set up.

Bing also feeds ChatGPT search and Copilot, so this matters more than its share of searches suggests.

## 4. Google Business Profile (the showroom)

1. Go to https://business.google.com and find or claim **Khushbuwaala**, Shop G/138, Eastern Banabithi Shopping Complex, South Banasree, Khilgaon, Dhaka 1219.
2. Check the details match the website exactly: name, address, phone, **hours (every day 10 AM to 10 PM, as the Stores page and the new structured data say)**. If the real hours differ, tell me and I change the website to match. Google trusts a shop more when the two agree.
3. Website: `https://khushbuwaala.com/stores`. Category: *Perfume store*.
4. Add 5 to 10 real photos (front of the shop, inside, shelves, bottles).
5. Ask happy customers for a Google review (the automatic order messages already have a review link setting: put the Google review link there in admin → Messages → Settings).

## 5. Google Merchant Center (free product listings)

1. Go to https://merchants.google.com, create or open the account for khushbuwaala.com and link it to Search Console.
2. **Products → Feeds → Add primary feed → Scheduled fetch**, address `https://<your backend address>/api/products/google-shopping-feed.xml`, daily. Country Bangladesh, language English, currency BDT.
3. **Shipping**: set your real delivery charges and times (Dhaka 1 to 2 days, outside Dhaka 2 to 3 days, and the charges from your delivery policy). Google needs these; the feed does not carry them.
4. **Returns**: set the exchange and refund rules from your policy pages (7 days for exchange).
5. Turn on **free listings** (Growth → Manage programs).
6. Inspired oils: the feed now says "Inspired by X – Perfume Oil", brand **Khushbuwaala**, and starts the description with "not the original brand's product". If Google still flags a product for "counterfeit" or "trademark", do not argue the product is original: change its name in the admin to something of your own (for example "Ocean Spice, inspired by Dior Sauvage") and keep the old address with a redirect. Tell me before renaming addresses.

**Meta (Facebook and Instagram) catalogue** can read the same feed: Commerce Manager → Catalogue → Data sources → Data feed → Scheduled → the same address.

## 6. Product data only you can fill (admin → Products)

**Start with `SEO-PRODUCT-DATA.csv`** (opens in Excel; made 23 December 2026 from the live shop). It lists 268 things to correct, product by product, with a suggested first sentence for inspired oils. Do them in this order:

1. **19 products whose notes are guesses** ("depending on variant", "in some versions", "N/A"). Finish these in Scent Review first: every description builds on them.
2. **34 inspired oils whose Brand box names another house.** The shop already shows Khushbuwaala; the box should say it too.
3. **53 inspired descriptions without "inspired by".** The page already adds the line under the name; the sheet has a sentence to paste.
4. **99 products with no Bangla text anywhere.** I did not draft these: too many of the notes are not checked yet.
5. **42 products whose main description is in Bangla.** Their Bangla pages now count for Google. The English page still shows Bangla: move the text to the Bangla box and write an English one.

The counts below are from 20 December; where they differ, the sheet is right.

These are the biggest remaining SEO gains. I did not write any of it, because the rules say no invented notes, lasting times or claims.

**a. Bangla descriptions: 99 of 141 products have none** (42 more have it in the main box). Each one you write adds a real Bangla product page to Google (Bangla searches like "উদ আতর দাম" then land on a Bangla page). Admin → product → *Bangla (বাংলা)* box. "Draft Bangla with AI" helps; read it before saving. Start with your best sellers.

**b. Inspired oils whose own description never says "inspired by" (53).** The page now adds an "Inspired by … not the original brand's product" line, title and description automatically, but the description you wrote still reads as if it were the perfume itself. Add one opening sentence like "Inspired by Dior Sauvage." to each:
Axe Signature; Escape; Black Afgano; Red African; Madawi; Fantasy Purple; Resala Arabian Oud; Tam Dao; Beli Noir; Ultra Male; Rose Exposed; Vampire Blood; Escada Moon; Blueberry Musk; Baccarat Rouge; Miss Dior; Bombshell; Tobacco Vanilla; Dior Sauvage; Cool Water; Marshmallow; Red Rose; Nisane Hacivate; Paris Hilton; Polo Blue; Good Girl; Issey Miyake; Hawas Fire; Gucci; Dunhill Desire; Hawas Ice; CLOUD; Sabaya; Tommy Hilfiger For Men; Gucci Flora; Givency; CK One; Juicy Apple; Infinity Sweet; One Man Show; Scandal Jean Paul Gaultier; Chocolate vanilla; YSL; Prada Candy; Creed Aventus; Pink Chiffon; Noir Extreme; Bvlgari Man; Bleu De Chanel; Sea Musk; One Million; Safari Blend; Zombie Blood.

**c. Inspired oils with the original house in the Brand field (34).** The shop and the feed now always say Khushbuwaala for these, so customers and Google no longer see it. Still, change the Brand field to "Khushbuwaala" so no future screen or export repeats it:
Black Afgano (Nasomatto); Red African (Al Haramain); Rose Exposed (Tom Ford); Vampire Blood (Euro Valley); Versace Eros (Versace); Escada Moon (ESCADA); Miss Dior (LUZI); Tobacco Vanilla (Tom Ford); Polo (Ralph Lauren); Dior Sauvage (Dior); Cool Water (DavidOff); Marshmallow (Kayali Eden); Acqua Di Gio (LUZI); Red Rose (Al Rehab); Nisane Hacivate (Nishane); Good Girl (Carolina Herrera); Issey Miyake (ISSEY MIYAKE); Royal Sapphire Thameen (Thameen); Hawas Fire (Rassasi); Neroli (Tom Ford); Gucci (GUCCI); CLOUD (LUZI); Sabaya (Al Rehab); Tommy Hilfiger For Men (Tommy); Gucci Flora (GUCCI); CK One (CK); Juicy Apple (Kayali Eden); Infinity Sweet (The Dua Brand); Naxos Xerjoff (Xerjoff); Prada Candy (Prada); Creed Aventus (Creed); Noir Extreme (Tom Ford); Bvlgari Man (Bvlgari); Bleu De Chanel (Chanel).

**d. Very short descriptions (under 40 words): thin pages.** Write a few true sentences each (what it is, sizes, how to wear it):
Mysore Bakhoor Attar (19 words); Mukhallat Honey (30); Red Rose (33); Chocolate vanilla (30); Shamamatul Amber (39); Silver Crown Crystal Attar Bottle (22); Yusuf Bhai Wulong Cha Extrait de Parfum (18); Yusuf Bhai Pour Homme EDP (18).

**e. Only one photo:** Yusuf Bhai Wulong Cha Extrait de Parfum; Yusuf Bhai Pour Homme EDP; Hasna Hena. Add at least two more (box, bottle in hand, size comparison).

**f. No gender set:** Yusuf Bhai Wulong Cha Extrait de Parfum; Yusuf Bhai Pour Homme EDP.

**g. Google product category empty on 53 products.** Not urgent: the feed now fills in "Perfume & Cologne" (Google's number 479) when it is empty.

**h. New boxes you can use any time** (after the admin deploy):
- Product → **Google extras**: a description of the main photo, and questions with answers (shown under the product and given to Google). Only real questions customers ask: sizes, alcohol-free, how to apply, delivery.
- Product → **Suggest** button (was "Auto-Generate"): fills an honest Google title and description; read it, then save.
- Categories → **Page text** button on each category: Google title and description, the line under the heading, a longer text and questions, in English and Bangla. Empty boxes keep the wording I wrote.

## 7. Home page rows saved in the admin

The default "All oud" link now points to `/oud-attar`. If you ever saved the home rows in admin → Home page content, your saved copy may still say `/artificial-oud` (it works through a redirect, but wastes Google's time). Open admin → Home page content, check each row's link, and save.

## 8. AI crawlers: decided, nothing to do

On 23 December 2026 you chose to **allow all** AI crawlers (ChatGPT, Claude, Perplexity, Gemini and others). robots.txt already does this, so nothing changed: assistants can read the shop, recommend it and link to it, and AI companies may use the text for training. Private pages stay blocked for everyone.

If you change your mind, the rule goes in `src/app/robots.ts`. Blocking only the training crawlers would still let assistants answer customers.

## 9. Regular upkeep (what keeps the SEO working)

**Every week (15 minutes)**
- Search Console → Pages: any new "Not indexed" errors? Performance: which searches bring visitors?
- Answer every Google review.

**Every month**
- Write 1 to 2 Bangla product descriptions for best sellers, and one blog post from the ideas list in SEO-KEYWORDS.md (in English and Bangla).
- Add photos to products that have only one or two.
- New products: fill the description (inspired oils start with "Inspired by …"), gender and at least three photos before publishing. Use **Suggest** for the Google title.

**Before each Eid**
- Publish a gift or Eid post four weeks before, and check `/gifts-and-packages` has stock and current prices.

**Never**
- Change a product's or page's address without telling me first (it needs a redirect, or Google drops the page).
- Write "authentic", "original" or "long-lasting" on inspired oils, or notes you have not checked.
- Copy the same description onto many products.
