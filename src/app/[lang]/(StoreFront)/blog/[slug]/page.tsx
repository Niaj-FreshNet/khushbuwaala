import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ChevronRight, MessageCircle, Sparkles } from "lucide-react";
import Link from "@/i18n/client";
import { siteConfig } from "@/config/site";
import { ProductCard } from "@/components/ReusableUI/ProductCard";
import BlogCardItem from "@/components/Modules/Blog/BlogCardItem";
import ShareButtons from "@/components/Modules/Blog/ShareButtons";
import { slimItem } from "@/lib/discovery";
import { fetchBlog, formatPostDate, localizeLinks, postText, scentGuideOpen, withHeadingIds } from "@/lib/blog";
import { absoluteUrl, fill, getDict, languageAlternates, ogLocale, pageLang } from "@/i18n/server";

type Props = {
  params: Promise<{ lang: string; slug: string }>;
  searchParams: Promise<{ preview?: string | string[] }>;
};

const previewOf = async (searchParams: Props["searchParams"]) => {
  const p = (await searchParams).preview;
  return typeof p === "string" && p ? p : undefined;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await pageLang(params);
  const data = await fetchBlog(slug, await previewOf(searchParams));
  if (!data) return { title: "Article not found", robots: { index: false, follow: true } };

  const post = data.blog;
  const text = postText(post, locale);
  const path = `/blog/${post.slug}`;
  const title = String(text.metaTitle || text.title).replace(/\s*[|–-]\s*Khushbuwaala.*$/i, "");
  const description = text.metaDescription || text.content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
  const image = post.imageUrl ? [{ url: post.imageUrl, width: 1200, height: 630, alt: post.imageAltText || post.title }] : [];
  return {
    title: { absolute: `${title} | ${locale === "bn" && text.translated ? "খুশবুওয়ালা" : "Khushbuwaala"}` },
    description,
    keywords: post.keywords ? post.keywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined,
    // A Bangla page without its own Bangla text points Google to the English one.
    alternates: languageAlternates(path, locale, text.translated || locale === "en" ? !!post.bn : false),
    robots: data.preview ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: "article",
      title: text.metaTitle || text.title,
      description,
      url: absoluteUrl(path, text.translated ? locale : "en"),
      images: image,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      ...ogLocale(text.translated ? locale : "en"),
    },
    twitter: { card: "summary_large_image", title: text.metaTitle || text.title, description, images: post.imageUrl ? [post.imageUrl] : [] },
  };
}

export default async function BlogPostPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { locale } = await pageLang(params);
  const [data, guideOpen] = await Promise.all([fetchBlog(slug, await previewOf(searchParams)), scentGuideOpen()]);
  if (!data) notFound();

  const t = getDict(locale).blog;
  const post = data.blog;
  const text = postText(post, locale);
  const { html, toc } = withHeadingIds(localizeLinks(text.content, text.translated ? locale : "en"));
  const pageUrl = absoluteUrl(`/blog/${post.slug}`, text.translated ? locale : "en");
  const category = post.category ? t.categories[post.category] : null;
  const published = formatPostDate(post.publishedAt, locale);
  const updatedLater = new Date(post.updatedAt).getTime() - new Date(post.publishedAt).getTime() > 3 * 24 * 3600 * 1000;
  const products = data.products.map((p) => slimItem(p, locale === "bn"));
  const whatsapp = `https://wa.me/${siteConfig.contact.whatsapp}?text=${encodeURIComponent(fill(t.whatsappText, { title: text.title }))}`;

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: text.title.slice(0, 110),
      description: text.metaDescription || undefined,
      image: post.imageUrl ? [post.imageUrl] : undefined,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      inLanguage: text.translated ? "bn" : "en",
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
      author: { "@type": "Organization", name: "Khushbuwaala", url: siteConfig.url },
      publisher: { "@type": "Organization", name: "Khushbuwaala", logo: { "@type": "ImageObject", url: `${siteConfig.url}/images/khushbuwaala.webp` } },
      articleSection: category || undefined,
      keywords: post.keywords || undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t.home, item: absoluteUrl("/", locale) },
        { "@type": "ListItem", position: 2, name: t.blog, item: absoluteUrl("/blog", locale) },
        { "@type": "ListItem", position: 3, name: text.title, item: pageUrl },
      ],
    },
    ...(text.faqs.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: text.faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-white text-[#1A1A1A]">
      {!data.preview && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      {data.preview && <div className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900">{t.preview}</div>}

      <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-neutral-500">
          <Link href="/" className="hover:text-neutral-800">{t.home}</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/blog" className="hover:text-neutral-800">{t.blog}</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="max-w-[220px] truncate font-medium text-neutral-900 sm:max-w-md">{text.title}</span>
        </nav>

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14">
          <article className="min-w-0" lang={text.translated ? locale : "en"}>
            {category && (
              <Link href={`/blog?category=${post.category}`} className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                {category}
              </Link>
            )}
            <h1 className="mb-3 mt-2 text-2xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-3xl">{text.title}</h1>
            {text.metaDescription && <p className="mb-4 text-[15px] leading-relaxed text-neutral-600 sm:text-base">{text.metaDescription}</p>}
            <p className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-neutral-100 pb-5 text-xs text-neutral-500">
              <span className="font-semibold text-neutral-900">Khushbuwaala</span>
              <span>·</span>
              <time dateTime={post.publishedAt}>{published}</time>
              {updatedLater && (
                <>
                  <span>·</span>
                  <time dateTime={post.updatedAt}>{fill(t.updated, { date: formatPostDate(post.updatedAt, locale) })}</time>
                </>
              )}
              <span>·</span>
              <span>{fill(t.readTime, { n: text.readMinutes })}</span>
            </p>
            {locale === "bn" && !text.translated && <p className="mb-5 rounded-lg bg-neutral-100 px-3 py-2 text-[13px] text-neutral-700">{t.englishOnly}</p>}

            {post.imageUrl && (
              <div className="relative mb-8 aspect-[1200/630] w-full overflow-hidden rounded-2xl bg-neutral-100">
                <Image src={post.imageUrl} alt={post.imageAltText || text.title} fill priority sizes="(max-width: 1024px) 100vw, 840px" className="object-cover" />
              </div>
            )}

            {toc.length > 2 && (
              <details className="mb-8 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 lg:hidden">
                <summary className="cursor-pointer text-sm font-semibold text-neutral-900">{t.contents}</summary>
                <ol className="mt-2 space-y-1.5 text-[14px]">
                  {toc.filter((i) => i.level === 2).map((i) => (
                    <li key={i.id}><a href={`#${i.id}`} className="text-neutral-700 underline-offset-2 hover:underline">{i.text}</a></li>
                  ))}
                </ol>
              </details>
            )}

            <div
              className="kw-prose kw-blog-body prose prose-neutral max-w-none prose-headings:scroll-mt-28 prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-neutral-900 prose-h2:mb-3 prose-h2:mt-10 prose-h2:text-xl sm:prose-h2:text-2xl prose-h3:mb-2 prose-h3:mt-7 prose-h3:text-lg prose-p:text-[15px] prose-p:leading-[1.8] prose-p:text-neutral-800 prose-a:font-medium prose-a:text-emerald-800 prose-li:text-[15px] prose-li:text-neutral-800 prose-table:text-[14px] prose-th:bg-neutral-50 prose-th:px-3 prose-th:py-2 prose-td:px-3 prose-td:py-2 prose-img:rounded-2xl"
              dangerouslySetInnerHTML={{ __html: html }}
            />

            {products.length > 0 && (
              <section aria-labelledby="blog-products-heading" className="mt-10 border-t border-neutral-200 pt-6">
                <h2 id="blog-products-heading" className="text-lg font-bold text-neutral-900 sm:text-xl">{t.fromShelf}</h2>
                <p className="mb-3 text-[13px] text-neutral-600">{t.fromShelfHint}</p>
                <ul className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3">
                  {products.map((p) => (
                    <li key={p.id}><ProductCard product={p} /></li>
                  ))}
                </ul>
              </section>
            )}

            <aside className="mt-10 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="text-base font-bold text-emerald-950">{t.ctaTitle}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-emerald-950/80">{t.ctaText}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
                  <MessageCircle className="h-4 w-4" /> {t.ctaWhatsapp}
                </a>
                {guideOpen && (
                  <Link href="/scent-guide" className="inline-flex items-center gap-2 rounded-full border border-emerald-700 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100">
                    <Sparkles className="h-4 w-4" /> {t.ctaGuide}
                  </Link>
                )}
              </div>
            </aside>

            {text.faqs.length > 0 && (
              <section aria-labelledby="blog-faq-heading" className="mt-10 border-t border-neutral-200 pt-6">
                <h2 id="blog-faq-heading" className="text-lg font-bold text-neutral-900 sm:text-xl">{t.faq}</h2>
                <dl className="mt-3 divide-y divide-neutral-200">
                  {text.faqs.map((f) => (
                    <div key={f.question} className="py-3">
                      <dt className="text-[15px] font-semibold text-neutral-900">{f.question}</dt>
                      <dd className="mt-1 text-[15px] leading-relaxed text-neutral-700">{f.answer}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            <div className="mt-8 border-t border-neutral-200 pt-5 lg:hidden">
              <ShareButtons title={text.title} url={pageUrl} labels={{ share: t.share, copyLink: t.copyLink, linkCopied: t.linkCopied }} />
            </div>
          </article>

          <aside className="sticky top-[calc(var(--kw-nav-offset,64px)+16px)] hidden space-y-8 lg:block">
            {toc.length > 0 && (
              <div className="border-t-2 border-neutral-900 pt-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-neutral-900">{t.contents}</p>
                <nav className="max-h-[420px] space-y-2 overflow-y-auto pr-2">
                  {toc.map((i) => (
                    <a key={i.id} href={`#${i.id}`} className={`block text-[13px] leading-snug hover:text-emerald-800 ${i.level === 3 ? "pl-3 text-neutral-500" : "font-medium text-neutral-700"}`}>
                      {i.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}
            <div className="border-t border-neutral-200 pt-5">
              <ShareButtons title={text.title} url={pageUrl} labels={{ share: t.share, copyLink: t.copyLink, linkCopied: t.linkCopied }} />
            </div>
          </aside>
        </div>

        {data.relatedBlogs.length > 0 && (
          <section aria-labelledby="blog-related-heading" className="mt-14 border-t border-neutral-200 pt-8">
            <h2 id="blog-related-heading" className="mb-5 text-lg font-bold text-neutral-900 sm:text-xl">{t.related}</h2>
            <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {data.relatedBlogs.map((c) => (
                <li key={c.id}><BlogCardItem card={c} locale={locale} compact /></li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
