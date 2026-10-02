import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { ScrollProgress } from "@/features/marketing/components/effects"
import { PauseOffscreen } from "@/features/marketing/components/pause-offscreen"

/** Every public page: the Mint scope, header, footer and a skip link. */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mint flex min-h-screen flex-col">
      <ScrollProgress />
      <PauseOffscreen />
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-m-mint px-4 py-2 font-extrabold text-m-on-mint focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}
