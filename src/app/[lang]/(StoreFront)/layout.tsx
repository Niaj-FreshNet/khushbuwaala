import BottomBar from "@/components/Shared/BottomBar"
import { Footer } from "@/components/Shared/Footer"
import { Navbar } from "@/components/Shared/Navbar"
import { PreOrderNoteProvider } from "@/components/ReusableUI/PreOrder"
import { ReactNode } from "react"
import { GuideFloat } from "@/components/Modules/Khushbuwaali/GuideDoors"
import { scentGuideOpen } from "@/lib/blog"
import { DEFAULT_STOREFRONT_SETTINGS, getStorefrontSettings } from "@/lib/storefrontSettings"

export default async function Layout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  // announcement bar text comes from the admin panel (falls back to built-in text).
  // Bangla pages show the Bangla built-in text while the owner has not written his own.
  const [{ notices, preOrder }, guideOpen] = await Promise.all([getStorefrontSettings(), scentGuideOpen()])
  const builtIn = notices.join("|") === DEFAULT_STOREFRONT_SETTINGS.notices.join("|")

  return (
    <PreOrderNoteProvider note={lang === "bn" ? preOrder.leadText.bn : preOrder.leadText.en}>
    <div className="min-h-screen flex flex-col">
      {/* Main Navigation (fixed at top) */}
      <Navbar notices={lang === "bn" && builtIn ? undefined : notices} guideOpen={guideOpen} />

      {/* Main content area */}
      {/* pt-16 to account for fixed navbar height (h-16) */}
      {/* pb-16 to account for fixed bottom bar height (h-16) on mobile */}
      <main className="flex-1 w-full max-w-full mx-auto pt-16 pb-8">{children}</main>

      {/* Footer */}
      <Footer guideOpen={guideOpen} />

      {/* Mobile Bottom Bar (fixed at bottom, hidden on large screens) */}
      <BottomBar guideOpen={guideOpen} />
      {/* The same door on a computer, bottom right */}
      <GuideFloat open={guideOpen} />
    </div>
    </PreOrderNoteProvider>
  )
}
