import Link from "next/link"
import { Mascot } from "@/components/brand/mascot"
import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"

export default function NotFound() {
  return (
    <div className="mint flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <Mascot pose="thinking" size={120} />
        <h1 className="mt-6 text-4xl font-black text-m-ink">This page wandered off.</h1>
        <p className="mt-3 max-w-md text-lg text-m-ink-muted">
          The link may be old: Vespor&rsquo;s web app has moved to iPhone and Android.
        </p>
        <nav aria-label="Helpful links" className="mt-8 flex flex-wrap justify-center gap-3">
          {[
            ["/", "Home"],
            ["/features", "Features"],
            ["/faq", "FAQ"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-full border-2 border-m-line bg-m-surface px-5 py-3 font-extrabold text-m-ink hover:border-m-mint"
            >
              {label}
            </Link>
          ))}
        </nav>
      </main>
      <SiteFooter />
    </div>
  )
}
