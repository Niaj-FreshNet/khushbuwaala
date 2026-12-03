import { Metadata } from "next";
import Link from "@/i18n/client"
import { Phone, MessageCircle, Mail, MapPin, PackageSearch } from "lucide-react";
import { siteConfig } from "@/config/site";
import { pageLang, languageAlternates } from "@/i18n/server";
import type { Messages } from "@/i18n/messages/en";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { locale, t } = await pageLang(params);
  return {
    title: t.contact.metaTitle,
    description: t.contact.metaDescription,
    alternates: languageAlternates("/contact", locale),
  };
}

// This page used to be a copy of the store locator. Someone who taps "Contact" wants to reach
// the shop, so the ways to do that come first; the showroom is one of them.
const waysFor = (c: Messages["contact"]) => [
  {
    icon: Phone,
    title: c.call,
    detail: siteConfig.contact.phone,
    href: `tel:${siteConfig.contact.phone}`,
    cta: c.callCta,
  },
  {
    icon: MessageCircle,
    title: c.whatsapp,
    detail: c.whatsappDetail,
    href: `https://wa.me/${siteConfig.contact.whatsapp}`,
    cta: c.whatsappCta,
  },
  {
    icon: MessageCircle,
    title: c.messenger,
    detail: c.messengerDetail,
    href: "https://m.me/111483794112905",
    cta: c.messengerCta,
  },
  {
    icon: Mail,
    title: c.email,
    detail: "khushbuwaala@gmail.com",
    href: "mailto:khushbuwaala@gmail.com",
    cta: c.emailCta,
  },
];

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { t } = await pageLang(params);
  const c = t.contact;
  const ways = waysFor(c);
  return (
    <div className="bg-gray-50 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl px-4">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{c.title}</h1>
        <p className="mt-2 text-gray-700">
          {c.intro}
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {ways.map((w) => (
            <a
              key={w.title}
              href={w.href}
              target={w.href.startsWith("http") ? "_blank" : undefined}
              rel={w.href.startsWith("http") ? "noopener noreferrer" : undefined}
              className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-emerald-300"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <w.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-gray-900">{w.title}</span>
                <span className="block truncate text-sm text-gray-600">{w.detail}</span>
                <span className="mt-0.5 block text-sm font-semibold text-emerald-700">{w.cta}</span>
              </span>
            </a>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden />
            <div>
              <h2 className="text-base font-semibold text-gray-900">{c.showroom}</h2>
              <p className="mt-1 text-sm text-gray-700">
                {c.address}
              </p>
              <Link href="/stores" className="mt-2 inline-block text-sm font-semibold text-emerald-700 underline underline-offset-2">
                {c.directions}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-start gap-3">
            <PackageSearch className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden />
            <div>
              <h2 className="text-base font-semibold text-gray-900">{c.ordered}</h2>
              <p className="mt-1 text-sm text-gray-700">{c.orderedText}</p>
              <Link href="/track-order" className="mt-2 inline-block text-sm font-semibold text-emerald-700 underline underline-offset-2">
                {c.track}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
