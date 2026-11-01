import Link from "next/link"
import { BrandMark } from "@/components/brand/mascot"
import { Container } from "@/features/marketing/components/ui"
import {
  FULL_SITE_PATHS,
  SITE_MODE,
  SUPPORT_EMAIL,
} from "@/features/marketing/marketing"

const ALL_GROUPS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
      { href: "/waitlist", label: "Waitlist" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/faq", label: "FAQ" },
      { href: "/support", label: "Support" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "/refund", label: "Refunds" },
    ],
  },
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
    <footer className="border-t border-m-line bg-m-surface">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <BrandMark />
          <p className="mt-3 max-w-xs text-sm text-m-ink-muted">
            Your college workspace for attendance, planning and study.
          </p>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="mt-3 inline-block text-sm font-bold text-m-mint-deep underline-offset-4 hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
        </div>
        {GROUPS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="text-sm font-extrabold text-m-ink">{group.title}</h2>
            <ul className="mt-3 space-y-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-m-ink-muted hover:text-m-ink"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <Container>
        <div className="footer-wordmark" aria-hidden="true">
          Vespor
        </div>
      </Container>
      <Container className="border-t border-m-line py-6 text-xs text-m-ink-muted">
        © {new Date().getFullYear()} Vespor. Made in India.
      </Container>
    </footer>
  )
}
