import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/brand/logo"

/** The company entity + support contact, in one place so every legal page agrees. */
export const LEGAL_ENTITY = "Tuenx Technologies Pvt. Ltd."
export const LEGAL_VENTURE = "Gaphatch"
export const SUPPORT_EMAIL = "hello@vespor.app"
/** Effective date shown on every policy — bump when a policy materially changes. */
export const LEGAL_EFFECTIVE = "August 1, 2026"

const footerLinks = [
  { href: "/about", label: "About" },
  { href: "/pricing", label: "Pricing" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refund", label: "Refunds" },
  { href: "/contact", label: "Contact" },
]

interface LegalLayoutProps {
  /** Small mono kicker above the title, e.g. "Legal · Privacy". */
  kicker: string
  title: string
  /** Optional one-line summary under the title. */
  intro?: string
  /** Set false for non-dated pages (e.g. About). */
  dated?: boolean
  children: React.ReactNode
}

/** Shared chrome for the public legal + about pages — same "academic document"
 *  identity as the pricing / contact surfaces (coral counterfoil, mono labels,
 *  perforated rule). Pages pass their prose as children. */
export function LegalLayout({
  kicker,
  title,
  intro,
  dated = true,
  children,
}: LegalLayoutProps) {
  return (
    <main className="flex min-h-screen flex-col bg-surface text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={36} />
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft className="h-4 w-4" /> Home
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/sign-up">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero — document header */}
      <section className="mx-auto w-full max-w-3xl px-4 pb-6 pt-16 sm:px-6">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-secondary">
          {kicker}
        </span>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          {title}
        </h1>
        {intro && <p className="mt-3 text-muted-foreground">{intro}</p>}
        {dated && (
          <p className="mt-4 font-mono text-[11px] tracking-[0.14em] text-muted-foreground">
            Effective {LEGAL_EFFECTIVE} · {LEGAL_ENTITY}
          </p>
        )}
        <div className="perforation mt-8" />
      </section>

      {/* Body prose — manual "prose" styles so we don't depend on the typography plugin */}
      <section className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 sm:px-6">
        <div
          className="
            space-y-9 text-sm leading-relaxed
            [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-foreground
            [&_h2]:flex [&_h2]:items-baseline [&_h2]:gap-2.5
            [&_h2>span.n]:font-mono [&_h2>span.n]:text-sm [&_h2>span.n]:font-semibold [&_h2>span.n]:text-secondary
            [&_p]:text-muted-foreground
            [&_ul]:mt-2 [&_ul]:space-y-2 [&_ul]:pl-1
            [&_li]:relative [&_li]:pl-5 [&_li]:text-muted-foreground
            [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:top-[0.55em] [&_li]:before:h-1.5 [&_li]:before:w-1.5 [&_li]:before:rounded-full [&_li]:before:bg-primary/50
            [&_strong]:font-semibold [&_strong]:text-foreground
            [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2
          "
        >
          {children}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            © {new Date().getFullYear()} {LEGAL_ENTITY}
          </span>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {footerLinks.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-foreground">
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </main>
  )
}

/** A numbered legal section: `<LegalSection n={1} title="…">…</LegalSection>`. */
export function LegalSection({
  n,
  title,
  children,
}: {
  n: number
  title: string
  children: React.ReactNode
}) {
  return (
    <section>
      <h2>
        <span className="n">{String(n).padStart(2, "0")}</span>
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}
