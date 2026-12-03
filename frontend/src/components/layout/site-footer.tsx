import Link from "next/link"
import { BrandMark, WingBrandMark } from "@/components/brand/mascot"
import { FooterWordmark } from "./footer-wordmark"
import { Container } from "@/features/marketing/components/ui"
import {
  FULL_SITE_PATHS,
  getPrimaryCta,
  SITE_MODE,
  SUPPORT_EMAIL,
} from "@/features/marketing/marketing"

const ALL_GROUPS = [
  {
    title: "Product",
    links: [
      { href: "/#features", label: "Features" },
      { href: "/#pricing", label: "Pricing" },
      { href: getPrimaryCta().href, label: "Sign up" },
    ],
  },
]

const legalLinks = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refund", label: "Refunds" },
]

// In teaser mode, drop links to pages that only exist in the full site.
const GROUPS = ALL_GROUPS.map((g) => ({
  ...g,
  links: g.links.filter(
    (l) => SITE_MODE === "full" || !FULL_SITE_PATHS.includes(l.href)
  ),
}))

export function SiteFooter() {
  return (
    <footer className="site-footer overflow-hidden bg-m-surface text-m-ink">
      <Container className="grid gap-6 pb-3 pt-8 sm:gap-10 sm:py-16 lg:grid-cols-[1.6fr_1fr_1fr] lg:gap-8">
        <div>
          <Link href="/" aria-label="Vespor home" className="inline-flex">
            {SITE_MODE === "full" ? <WingBrandMark /> : <BrandMark />}
          </Link>
        </div>
        <div className="col-span-full grid grid-cols-2 gap-6 sm:gap-8 lg:col-span-2">
          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-sm text-m-ink-muted">{group.title}</h2>
              <ul className="mt-2 space-y-0 sm:mt-4 sm:space-y-3">
                {group.links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-flex min-h-9 items-center text-base underline-offset-4 hover:underline sm:min-h-0"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="min-w-0">
            <h2 className="text-sm text-m-ink-muted">Email</h2>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="mt-1 inline-flex min-h-9 max-w-full items-center break-all text-base underline-offset-4 hover:underline sm:mt-4 sm:min-h-0"
            >
              {SUPPORT_EMAIL}
            </a>
          </div>
        </div>
      </Container>
      <Container className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 pb-5 pt-3 sm:gap-x-10 sm:gap-y-4 sm:py-6 text-sm text-m-ink-muted">
        <p>© {new Date().getFullYear()} Vespor.</p>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-4 sm:gap-x-6">
          {legalLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center hover:text-m-ink sm:min-h-0"
            >
              {label}
            </Link>
          ))}
        </nav>
      </Container>
      <FooterWordmark />
    </footer>
  )
}
