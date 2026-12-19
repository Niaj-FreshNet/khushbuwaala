import type { Metadata } from "next"

// A personal or one-time page (account, password, payment result): kept out of search results.
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function PrivatePageLayout({ children }: { children: React.ReactNode }) {
  return children
}
