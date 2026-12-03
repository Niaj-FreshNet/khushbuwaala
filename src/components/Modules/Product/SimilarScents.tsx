import Link from "@/i18n/client"
import { fetchSimilar, slimItem } from "@/lib/discovery";
import { FAMILY_PAGES } from "@/config/scentPages";
import { ProductCard } from "@/components/ReusableUI/ProductCard";
import type { Locale } from "@/i18n/config";
import { getDict, fill } from "@/i18n/server";

// Perfumes that smell alike (shared notes and scent families, in stock), from the discovery API.
// Rendered on the server so the links are part of the page. Shows nothing if there are none.
export default async function SimilarScents({ slug, name, familyId, familyBn, locale = "en" }: { slug: string; name: string; familyId?: string; familyBn?: string; locale?: Locale }) {
  const t = getDict(locale).product.similar;
  const family = locale === "bn" ? familyBn : familyId && FAMILY_PAGES[familyId]?.name.toLowerCase();
  const items = (await fetchSimilar(slug, 8)).map((i) => slimItem(i, locale === "bn"));
  if (!items.length) return null;

  return (
    <section aria-labelledby="similar-heading" className="px-3 py-6 sm:px-4 lg:px-6">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 id="similar-heading" className="text-lg font-bold text-stone-900 sm:text-xl">
            {fill(t.heading, { name })}
          </h2>
          <p className="text-[13px] text-stone-600">{t.hint}</p>
        </div>
        {familyId && (
          <Link href={FAMILY_PAGES[familyId] ? `/scents/${familyId}` : `/shop?families=${familyId}`} className="shrink-0 text-sm font-semibold text-emerald-800 underline underline-offset-2">
            {family ? fill(t.moreFamily, { family }) : t.moreSimilar}
          </Link>
        )}
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <ProductCard product={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
