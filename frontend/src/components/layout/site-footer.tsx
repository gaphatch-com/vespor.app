import Link from "next/link"
import { Logo } from "@/components/brand/logo"
import { getPrimaryCta } from "@/features/marketing/marketing"

// WAITLIST_MODE is a build-time-inlined NEXT_PUBLIC_ read, so a module-level
// call is deterministic — same pattern the header used before this change.
const cta = getPrimaryCta()

const columns = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
      { href: "/#faq", label: "FAQ" },
      { href: "/news", label: "News & events" },
      { href: cta.href, label: cta.label },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "mailto:hello@vespor.app", label: "hello@vespor.app" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
      { href: "/refund", label: "Refund policy" },
    ],
  },
]

/** Shared quiet footer — logo, a one-liner, and three sentence-case link columns. */
export function SiteFooter() {
  return (
    <footer className="safe-bottom border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div className="flex flex-col gap-3">
            <Link href="/" className="flex items-center gap-2">
              <Logo size={30} />
            </Link>
            <p className="max-w-xs text-sm text-muted-foreground">
              Your academic second brain — notes, attendance, marks, and AI
              study tools. Built for Indian college students.
            </p>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <div key={col.title} className="flex flex-col gap-3">
              <p className="text-xs font-medium text-muted-foreground">
                {col.title}
              </p>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-sm text-foreground/80 transition hover:text-primary"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 sm:flex-row">
          <span className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Vespor. All rights reserved.
          </span>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <Link href="/privacy" className="hover:text-primary">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-primary">
              Terms
            </Link>
            <Link href="/refund" className="hover:text-primary">
              Refund
            </Link>
            <Link href="/contact" className="hover:text-primary">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
