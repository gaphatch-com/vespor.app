import Link from "next/link"
import { Menu } from "lucide-react"
import { BrandMark } from "@/components/brand/mascot"
import { Container, PrimaryCta } from "@/features/marketing/components/ui"
import { SITE_MODE } from "@/features/marketing/marketing"
import { SignInButton } from "@/components/layout/sign-in-button"

const FULL_NAV = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/support", label: "Support" },
]

// Before launch: nothing that reveals the product.
const TEASER_NAV = [
  { href: "/waitlist", label: "Waitlist" },
  { href: "/support", label: "Support" },
  { href: "/contact", label: "Contact" },
]

const NAV = SITE_MODE === "full" ? FULL_NAV : TEASER_NAV

/** Public site header: solid surface, hairline border, one CTA. The mobile
 *  menu is a native <details>, so it works before (or without) JavaScript. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/70 shadow-[0_1px_0_rgba(18,38,30,0.06)] backdrop-blur-xl backdrop-saturate-150">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Vespor home" className="rounded-full">
          <BrandMark />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-bold text-m-ink transition-colors hover:bg-m-mint/15 hover:text-m-mint-deep"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <SignInButton />
          <PrimaryCta className="hidden min-h-11 px-5 text-sm sm:inline-flex" />
          <details className="group relative md:hidden">
            <summary
              className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full text-m-ink hover:bg-m-line [&::-webkit-details-marker]:hidden"
              aria-label="Menu"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </summary>
            <nav
              aria-label="Mobile"
              className="absolute right-0 top-12 w-60 rounded-3xl border border-white/70 bg-white/90 p-2 shadow-xl backdrop-blur-xl"
            >
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block rounded-xl px-4 py-3 text-base font-bold text-m-ink hover:bg-m-line"
                >
                  {item.label}
                </Link>
              ))}
              <PrimaryCta className="mt-2 w-full sm:hidden" />
            </nav>
          </details>
        </div>
      </Container>
    </header>
  )
}
