import Link from "next/link"
import { Logo } from "@/components/brand/logo"
import { StatusLamp } from "@/components/control/status-lamp"

const columns = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
      { href: "/news", label: "News & events" },
      { href: "/waitlist", label: "Join the waitlist" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/news", label: "Updates" },
      { href: "mailto:hello@vespor.app", label: "hello@vespor.app" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
    ],
  },
]

/** Shared product-grade footer — an instrument panel with mono columns. */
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
              Your academic second brain — notes, attendance, AI study tools,
              and a WhatsApp bot. Built for Indian college students.
            </p>
            <p className="label-mono">Made in India 🇮🇳</p>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <div key={col.title} className="flex flex-col gap-3">
              <p className="label-mono">{col.title}</p>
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
          <div className="flex items-center gap-4">
            <span className="font-mono text-xs text-muted-foreground">
              © {new Date().getFullYear()} Vespor. All rights reserved.
            </span>
            <StatusLamp
              tone="safe"
              label="OPERATIONAL"
              className="hidden sm:inline-flex"
            />
          </div>
          <div className="flex items-center gap-4 font-mono text-xs text-muted-foreground">
            <Link href="/privacy" className="hover:text-primary">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-primary">
              Terms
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
