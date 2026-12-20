import type { Metadata } from "next";
import { pageLang, languageAlternates, ogLocale } from "@/i18n/server";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { locale, t } = await pageLang(params);
  const title = `${t.cart.title} | ${t.common.siteName}`;
  return {
    title: t.cart.title,
    description: t.cart.metaDescription,
    openGraph: { title, description: t.cart.metaDescription, type: "website", ...ogLocale(locale), siteName: t.common.siteName },
    twitter: { card: "summary", title, description: t.cart.metaDescription },
    robots: { index: false, follow: true },
    alternates: languageAlternates("/cart", locale),
  };
}

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}

    </>
  );
}
