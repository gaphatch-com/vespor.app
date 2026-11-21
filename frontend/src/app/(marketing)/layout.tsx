import type { Viewport } from "next"
import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { PauseOffscreen } from "@/features/marketing/components/pause-offscreen"

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#ffffff",
}

/** Every public page: the Mint scope, header, footer and a skip link. */
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="mint college-theme flex min-h-screen flex-col">
      <noscript>
        <style>{`.mint [style*="opacity:0"], .mint [style*="opacity: 0"] { opacity: 1 !important; transform: none !important; }`}</style>
      </noscript>
      <PauseOffscreen />
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-m-mint px-4 py-2 font-extrabold text-m-on-mint focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}
