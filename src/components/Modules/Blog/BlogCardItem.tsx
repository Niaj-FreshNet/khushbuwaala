import Image from "next/image";
import Link from "@/i18n/client";
import { cardText, formatPostDate, type BlogCard } from "@/lib/blog";
import type { Locale } from "@/i18n/config";
import { getDict, fill } from "@/i18n/server";

/** One post in a list: cover, category, title, short text, date and reading time. */
export default function BlogCardItem({ card, locale, priority = false, compact = false }: { card: BlogCard; locale: Locale; priority?: boolean; compact?: boolean }) {
  const t = getDict(locale).blog;
  const text = cardText(card, locale);
  const category = card.category ? t.categories[card.category] : null;
  return (
    <article className="group flex h-full flex-col">
      <Link href={`/blog/${card.slug}`} className="relative mb-3 block aspect-[1200/630] w-full overflow-hidden rounded-2xl bg-neutral-100">
        <Image
          src={card.imageUrl || "/images/placeholder.webp"}
          alt={card.imageAltText || text.title}
          fill
          priority={priority}
          sizes={compact ? "(max-width: 640px) 100vw, 33vw" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      </Link>
      <div className="flex flex-1 flex-col">
        {category && <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">{category}</span>}
        <h3 className={`mt-1 font-semibold leading-snug text-neutral-900 group-hover:text-emerald-800 ${compact ? "text-[15px]" : "text-base sm:text-[17px]"}`}>
          <Link href={`/blog/${card.slug}`}>{text.title}</Link>
        </h3>
        {!compact && <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-neutral-600">{text.excerpt}</p>}
        <p className="mt-2 text-[12px] text-neutral-500">
          {formatPostDate(card.publishedAt, locale)} · {fill(t.readTime, { n: text.readMinutes })}
        </p>
      </div>
    </article>
  );
}
