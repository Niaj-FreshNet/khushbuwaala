import type { Metadata } from "next";
import { pageLang } from "@/i18n/server";

// The page behind the review link in the "thank you" message after delivery. Personal to one
// order, so search engines are told to leave it out.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageLang(params);
  return {
    title: t.review.metaTitle,
    description: t.review.metaDescription,
    robots: { index: false, follow: false },
  };
}

export default function ReviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
