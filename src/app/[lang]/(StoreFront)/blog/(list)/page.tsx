import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { ChevronRight } from "lucide-react";
import Link from "@/i18n/client";
import BlogCardItem from "@/components/Modules/Blog/BlogCardItem";
import { BLOG_CATEGORY_IDS, fetchBlogList, isBlogCategory, type BlogCategory } from "@/lib/blog";
import { absoluteUrl, fill, getDict, ogLocale, pageLang } from "@/i18n/server";

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ page?: string | string[]; category?: string | string[] }>;
};

const readQuery = async (searchParams: Props["searchParams"]) => {
  const q = await searchParams;
  const page = Math.max(1, Math.floor(Number(typeof q.page === "string" ? q.page : 1) || 1));
  const category = isBlogCategory(q.category) ? q.category : undefined;
  return { page, category };
};

/** "/blog", "/blog?category=CARE&page=2" */
const listPath = (page: number, category?: BlogCategory) => {
  const q = new URLSearchParams();
  if (category) q.set("category", category);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/blog?${s}` : "/blog";
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale, t } = await pageLang(params);
  const { page, category } = await readQuery(searchParams);
  const data = await fetchBlogList(page, category);
  const hasPosts = (data?.data.length ?? 0) > 0;
  const anyBangla = !!data?.data.some((c) => c.bn);
  const path = listPath(page, category);
  const title = [category ? t.blog.categories[category] : t.blog.metaTitle, page > 1 ? fill(t.blog.pageOf, { page, total: data?.meta.totalPage ?? page }) : ""]
    .filter(Boolean)
    .join(" · ");
  // The Bangla list is its own page once any post has a Bangla version; until then it points to the English one.
  const translated = anyBangla;
  return {
    title,
    description: t.blog.metaDescription,
    alternates: translated
      ? { canonical: absoluteUrl(path, locale), languages: { en: absoluteUrl(path, "en"), bn: absoluteUrl(path, "bn"), "x-default": absoluteUrl(path, "en") } }
      : { canonical: absoluteUrl(path, "en") },
    robots: hasPosts ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title,
      description: t.blog.metaDescription,
      url: absoluteUrl(path, locale),
      type: "website",
      siteName: siteConfig.name,
      images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: title }],
      ...ogLocale(locale),
    },
  };
}

export default async function BlogPage({ params, searchParams }: Props) {
  const { locale } = await pageLang(params);
  const t = getDict(locale).blog;
  const { page, category } = await readQuery(searchParams);
  const data = await fetchBlogList(page, category);
  const cards = data?.data ?? [];
  const totalPage = data?.meta.totalPage ?? 1;

  const chip = (active: boolean) =>
    `inline-flex shrink-0 items-center rounded-lg border px-3.5 py-1.5 text-[13px] font-medium ${active ? "border-emerald-800 bg-emerald-800 text-white" : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-500"}`;

  return (
    <main className="min-h-screen bg-white pb-16 text-[#1A1A1A]">
      <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-neutral-500">
          <Link href="/" className="hover:text-neutral-800">{t.home}</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="font-medium text-neutral-900">{t.blog}</span>
        </nav>

        <header className="mb-6">
          <h1 className="mb-2 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">{t.heading}</h1>
          <p className="max-w-xl text-[15px] leading-relaxed text-neutral-600">{t.intro}</p>
        </header>

        <nav aria-label={t.blog} className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href="/blog" className={chip(!category)}>{t.all}</Link>
          {BLOG_CATEGORY_IDS.map((id) => (
            <Link key={id} href={listPath(1, id)} className={chip(category === id)}>{t.categories[id]}</Link>
          ))}
        </nav>

        {cards.length === 0 ? (
          <p className="py-20 text-center text-[15px] text-neutral-600">{t.empty}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => (
              <li key={c.id}><BlogCardItem card={c} locale={locale} priority={i < 3} /></li>
            ))}
          </ul>
        )}

        {totalPage > 1 && (
          <nav aria-label={fill(t.pageOf, { page, total: totalPage })} className="mt-12 flex items-center justify-between gap-3 border-t border-neutral-200 pt-6 text-sm">
            {page > 1 ? (
              <Link href={listPath(page - 1, category)} rel="prev" className="font-semibold text-emerald-800 hover:underline">← {t.newer}</Link>
            ) : <span />}
            <span className="text-neutral-600">{fill(t.pageOf, { page, total: totalPage })}</span>
            {page < totalPage ? (
              <Link href={listPath(page + 1, category)} rel="next" className="font-semibold text-emerald-800 hover:underline">{t.older} →</Link>
            ) : <span />}
          </nav>
        )}
      </div>
    </main>
  );
}
