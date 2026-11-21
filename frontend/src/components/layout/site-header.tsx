import Link from "next/link"
import { MobileSiteNav } from "./mobile-site-nav"
import { BrandMark, WingBrandMark } from "@/components/brand/mascot"
import { Container, PrimaryCta } from "@/features/marketing/components/ui"
import { SITE_MODE } from "@/features/marketing/marketing"
import { SignInButton } from "@/components/layout/sign-in-button"

const FULL_NAV = [
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
]

// Before launch: nothing that reveals the product.
const TEASER_NAV = [{ href: "/waitlist", label: "Waitlist" }]

const NAV = SITE_MODE === "full" ? FULL_NAV : TEASER_NAV

/** Public site header with a full-screen menu on mobile. */
export function SiteHeader() {
  const brand = SITE_MODE === "full" ? <WingBrandMark /> : <BrandMark />

  return (
    <header className="sticky top-0 z-40 bg-white/85">
      <Container className="flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link href="/" aria-label="Vespor home" className="rounded-full">
          {brand}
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
          <PrimaryCta className="hidden min-h-11 whitespace-nowrap px-5 text-sm md:inline-flex" />
          <MobileSiteNav brand={brand} links={NAV} />
        </div>
      </Container>
    </header>
  )
}
