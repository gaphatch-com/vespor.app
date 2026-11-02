import Link from "next/link"
import { MobileSiteNav } from "./mobile-site-nav"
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
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/85 shadow-[0_1px_0_rgba(18,38,30,0.06)]">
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
          <MobileSiteNav links={NAV} />
        </div>
      </Container>
    </header>
  )
}
