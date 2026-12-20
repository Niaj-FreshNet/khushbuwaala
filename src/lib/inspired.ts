// Inspired perfume oils are Khushbuwaala's own oils made to smell like a well-known perfume.
// Everywhere the shop names one for search engines or link previews it says "inspired by" and the
// brand is Khushbuwaala: it must never read as the original house's product.

type WithCategory = { category?: { categoryName?: string | null } | null };

export const INSPIRED_CATEGORY = "INSPIRED PERFUME OIL";

export const isInspired = (product: WithCategory): boolean =>
  (product.category?.categoryName ?? "").trim().toUpperCase() === INSPIRED_CATEGORY;

/** "Inspired by Dior Sauvage" (left as it is when the name already says so). */
export const inspiredByName = (name: string): string =>
  /inspired by/i.test(name) ? name.trim() : `Inspired by ${name.trim()}`;

/** The brand to show search engines: Khushbuwaala for inspired oils, else the stored brand. */
export function brandFor(product: WithCategory & { brand?: string | null }): string | null {
  if (isInspired(product)) return "Khushbuwaala";
  const brand = product.brand?.trim();
  if (!brand) return null;
  return /^khushbu\s*waala$/i.test(brand) ? "Khushbuwaala" : brand;
}
