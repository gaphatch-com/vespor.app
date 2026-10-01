import Link from "next/link"
import { Menu } from "lucide-react"
import { BrandMark } from "@/components/brand/mascot"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Container, PrimaryCta } from "@/features/marketing/components/ui"

const NAV = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/support", label: "Support" },
]

/** Public site header: solid surface, hairline border, one CTA. The mobile
 *  menu is a native <details>, so it works before (or without) JavaScript. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-m-line bg-m-surface/95 backdrop-blur supports-[backdrop-filter]:bg-m-surface/85">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Vespor home" className="rounded-full">
          <BrandMark />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-bold text-m-ink hover:bg-m-line"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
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
              className="absolute right-0 top-12 w-56 rounded-2xl border border-m-line bg-m-surface p-2 shadow-lg"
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
