import { fetchBlogsForProduct } from "@/lib/blog";
import type { Locale } from "@/i18n/config";
import { getDict, fill } from "@/i18n/server";
import BlogCardItem from "./BlogCardItem";

/** On a product page: articles that feature this product. Shows nothing when there are none. */
export default async function ProductArticles({ slug, name, locale }: { slug: string; name: string; locale: Locale }) {
  const cards = await fetchBlogsForProduct(slug);
  if (!cards.length) return null;
  const t = getDict(locale).blog;
  return (
    <section aria-labelledby="product-articles-heading" className="px-3 py-6 sm:px-4 lg:px-6">
      <h2 id="product-articles-heading" className="mb-3 text-lg font-bold text-stone-900 sm:text-xl">
        {fill(t.readMoreAbout, { name })}
      </h2>
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <li key={c.id}>
            <BlogCardItem card={c} locale={locale} compact />
          </li>
        ))}
      </ul>
    </section>
  );
}
