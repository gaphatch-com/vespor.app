import Link from "next/link"
import { Mascot } from "@/components/brand/mascot"
import { SITE_MODE } from "@/features/marketing/marketing"
import MarketingLayout from "./(marketing)/layout"

export default function NotFound() {
  return (
    <MarketingLayout>
      <section className="flex flex-col items-center px-4 py-20 text-center">
        <Mascot pose="thinking" size={120} />
        <h1 className="mt-6 text-4xl font-black text-m-ink">
          This page wandered off.
        </h1>
        <p className="mt-3 max-w-md text-lg text-m-ink-muted">
          This link may be outdated.
        </p>
        <nav
          aria-label="Helpful links"
          className="mt-8 flex flex-wrap justify-center gap-3"
        >
          {[
            ["/", "Home"],
            ...(SITE_MODE === "full" ? [["/#features", "Features"]] : []),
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
      </section>
    </MarketingLayout>
  )
}
