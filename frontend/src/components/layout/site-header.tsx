"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/brand/logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { cn } from "@/lib/utils"

const navLinks = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
  { href: "/news", label: "News" },
  { href: "/contact", label: "Contact" },
]

const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"
const ctaHref = waitlistMode ? "/waitlist" : "/sign-up"
const ctaLabel = waitlistMode ? "Join the waitlist" : "Get started"

/**
 * Shared marketing header — a floating frosted-glass island, detached from
 * the top edge (kinso-style), so the page scrolls softly behind it.
 * Collapses to a hamburger menu on mobile.
 */
export function SiteHeader() {
  const [open, setOpen] = useState(false)

  return (
    <header className="safe-top sticky top-0 z-40 px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="glass warm-shadow-lg mx-auto max-w-5xl overflow-hidden rounded-2xl border border-border/60">
      <div className="flex h-14 items-center justify-between px-4 sm:px-5">
        <Link
          href="/"
          className="flex items-center gap-2"
          onClick={() => setOpen(false)}
        >
          <Logo size={34} />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex"
          >
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href={ctaHref}>{ctaLabel}</Link>
          </Button>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground transition hover:bg-accent md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile panel — drops inside the floating island */}
      <div
        className={cn(
          "overflow-hidden border-t border-border/60 md:hidden",
          open ? "max-h-96" : "max-h-0 border-t-0"
        )}
        style={{ transition: "max-height 0.25s ease" }}
      >
        <nav className="flex flex-col gap-1 px-4 py-3">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-accent"
            >
              {l.label}
            </Link>
          ))}
          <div className="mt-2 flex flex-col gap-2 border-t border-border/60 pt-3">
            <Button asChild variant="outline" onClick={() => setOpen(false)}>
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild onClick={() => setOpen(false)}>
              <Link href={ctaHref}>{ctaLabel}</Link>
            </Button>
          </div>
        </nav>
      </div>
      </div>
    </header>
  )
}
