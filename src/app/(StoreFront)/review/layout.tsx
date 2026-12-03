import type { Metadata } from "next";

// The page behind the review link in the "thank you" message after delivery. Personal to one
// order, so search engines are told to leave it out.
export const metadata: Metadata = {
  title: "Review your order",
  description: "Tell us how you liked the perfumes from your order.",
  robots: { index: false, follow: false },
};

export default function ReviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
