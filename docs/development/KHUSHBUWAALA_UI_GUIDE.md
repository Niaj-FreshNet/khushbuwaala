# Khushbuwaala Storefront — UI Guide

Read this before changing anything a customer sees. It is for the shop (this repo), not the admin panel.
Decided 2026-12-13. Basis: WCAG 2.2 (contrast, target size), Nielsen Norman Group (design tokens, consistency), and the shop's own phone testing.

## The one rule
Change the look in **one place** (theme values in `src/app/globals.css`, or a shared part in `src/components/ui`), never page by page. If you need something the guide does not cover, add it here first.

## Formal and uncluttered (owner's rule, 2026-12-14)
The shop must look like a professional shop, not like something made by an AI tool.
- An icon only where it helps to use the page (cart, search, back, send). No sparkles, emojis, stars or "New" badges as decoration.
- Say a thing once. No second button, box or section for something that is already on the page.
- Plain headings on the left (`SectionTitle`, with a "see all" link at the right). No lines under headings, no coloured glows.
- Short, formal words. No slogans, no chatty helper lines under every heading.
- Product page: nothing that leads away from Add to Cart and Buy Now above the details. Home page: products first, few other sections.

## Colour
| Use | Class | Note |
| --- | --- | --- |
| Main action, selected state, links, focus | `emerald-700` (`primary`), hover `emerald-800` | White text on it passes 4.5:1. Never white text on emerald-500/600. |
| Soft brand background | `emerald-50`, border `emerald-200`, text `emerald-800` | |
| **Buy Now only** | `<Button variant="buy">` or `bg-buy`, hover `bg-buy-hover` | Plain red like the logo, no gradient (2026-12-15). No other action is solid red. |
| WhatsApp only | `bg-whatsapp`, hover `bg-whatsapp-hover` | Darker than WhatsApp's own green so white text is readable. On the product page the WhatsApp button is outlined: `border-gray-300 bg-white text-whatsapp`. |
| Call / second contact button | `border-gray-300 bg-white text-gray-900` | Outlined, so Add to Cart and Buy Now are the two strong buttons. |
| Text | `gray-900` headings, `gray-700`/`600` body, `gray-500` small print | Nothing lighter than `gray-500` for text that must be read. |
| Order status | pending amber, processing blue, shipped purple, delivered emerald, cancelled red | `-50` background, `-700` text. |
| Errors, sale warnings | red | |
| Notices | amber `-50` background, `-900` text | |

`green-*` is mapped to emerald and `stone-*`/`neutral-*` to gray in the theme, so old classes still look right. Write `emerald` and `gray` in new code. No new blue, purple or pink decoration (status colours and other companies' logos are the exception).

## Corners
Balanced, not bubbly. The owner saw 16px cards and pill-shaped buttons and said more rounding does not look good (2026-12-13).

| Size | Class | For |
| --- | --- | --- |
| 6px | `rounded-md` | small tags, tiny controls |
| 8px | `rounded-xl` / `rounded-lg` | buttons, fields, filter and choice chips, small boxes |
| 12px | `rounded-2xl` | cards, photos, panels, pop-ups |
| circle | `rounded-full` | only true circles: round icon buttons, count bubbles, dots, switches, progress bars |

No pill-shaped buttons, chips or fields. Do not raise these sizes. Square only: full-width header, announcement bar, bottom bar, and pictures that touch the screen edge. No `rounded-[..px]`.

## Buttons
- Use `Button` from `ui/button`. Variants: default (main), `buy`, `outline` / `secondary` (second choice), `ghost` / `link` (quiet).
- One main button per screen area. Buy Now + Add to Cart is the only pair.
- Height: main action on a phone at least 44px (`h-11`; checkout-style full width `h-12`, `text-base font-bold`). Small buttons inside a list: at least 32px. Nothing tappable under 24px.
- Labels: sentence or title case, no letter spacing, weight `semibold` or `bold` (never extrabold/black).

## Fields
`ui/input`, `ui/textarea`, `ui/select`: 8px corners, 16px text on phones (stops iPhone zoom), one thin green focus line (set globally).

## Text sizes (phone → computer)
Page title 24 → 30 · task page title (cart, checkout, tracking, thank-you) 20 → 24 · home section title 20 → 28 (use `SectionTitle`) · heading inside a page 18 → 20 · body 14 (15–16 for long reading, use `.kw-prose`) · small print 12 · nothing under 11.

## Layout and depth
- Full-width sections: `mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8`. Forms and reading pages stay narrower.
- Gap between home sections: `mb-8 sm:mb-10 lg:mb-12`.
- Two shadows: `shadow-sm` (resting), `shadow-lg` (floating: menus, sheets, pop-ups).
- Gradients use `bg-linear-to-*` with a solid colour underneath; sticky bars are plain white.

## Home banners

- One calm scene with one real product on the right (below the middle on phones) and empty space on the left for the words. No text inside the picture.
- Sizes: 2880 × 1020 for computers, 1080 × 1200 for phones. All banners the same size.
- Words: a short title, one short line, one button. Both languages. No offer or number that is not true today.
- Title in the `kw-display` face (Marcellus, Bangla serif for Bangla). Banners are the only place it is used.
- White words on a dark picture, black words on a light one (`textColor`).
- Three banners at most.

## States
- Loading: a skeleton in the same shape and corners as the real thing.
- Empty: icon, one line saying why, one button to go on.
- Error: red text next to the thing that failed, saying what to do.
- Disabled: faded, not a different colour. Pre-order: the shared `PreOrder` parts.

## Before shipping a screen
1. Look at it at 360px, 390px and desktop, in English and Bangla (`/bn/...`).
2. No sideways scrolling; photos' tops are never covered (names are printed there).
3. New words exist in both `en.ts` and `bn.ts`.
4. Say whether the check was a real device or a browser simulation.
