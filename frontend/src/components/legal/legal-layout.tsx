import { Reveal } from "@/features/marketing/components/motion"
import { Container } from "@/features/marketing/components/ui"

/** The company entity and support contact, in one place so every legal page agrees. */
export const LEGAL_ENTITY = "Tuenx Technologies Pvt. Ltd."
export const LEGAL_VENTURE = "Gaphatch"
export const SUPPORT_EMAIL = "hello@vespor.app"

/**
 * Effective date shown on every policy. Frozen: these policies were published
 * with this date, and once someone has accepted a policy on a given date that
 * date is a fact about an agreement, not a display value. A later revision
 * needs its own literal date.
 */
export const LEGAL_EFFECTIVE = "August 10, 2026"

interface LegalLayoutProps {
  kicker: string
  title: string
  intro?: string
  /** Set false for non-dated pages. */
  dated?: boolean
  children: React.ReactNode
}

/** Shared frame for the legal pages, inside the public site's Mint layout.
 *  Restyled only: the policy text lives in each page and is unchanged. */
export function LegalLayout({
  kicker,
  title,
  intro,
  dated = true,
  children,
}: LegalLayoutProps) {
  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <Reveal y={16}>
        <p className="text-sm font-semibold text-m-mint-deep">{kicker}</p>
        <h1 className="mt-2 text-balance text-4xl leading-none text-m-ink sm:text-6xl">
          {title}
        </h1>
        {intro && <p className="mt-3 text-lg text-m-ink-muted">{intro}</p>}
        {dated && (
          <p className="mt-3 text-sm text-m-ink-muted">
            Effective {LEGAL_EFFECTIVE} · {LEGAL_ENTITY}
          </p>
        )}
      </Reveal>
      <div
        className="
          mt-10 space-y-9 border-t border-m-line pt-8 leading-relaxed sm:pt-10
          [&_h2]:mb-3 [&_h2]:flex [&_h2]:items-baseline [&_h2]:gap-3 [&_h2]:text-xl [&_h2]:font-black [&_h2]:text-m-ink
          [&_p]:text-m-ink-muted
          [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_li]:text-m-ink-muted
          [&_strong]:font-bold [&_strong]:text-m-ink
          [&_a]:font-bold [&_a]:text-m-mint-deep [&_a]:underline [&_a]:underline-offset-2
        "
      >
        {children}
      </div>
    </Container>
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
        <span className="text-base font-extrabold text-m-mint-deep">
          {String(n).padStart(2, "0")}
        </span>
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}
