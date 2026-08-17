import { StatusLamp } from "@/components/control/status-lamp"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/features/marketing/components/reveal"
import { LAUNCH_LABEL } from "@/features/marketing/marketing"

/** The company entity + support contact, in one place so every legal page agrees. */
export const LEGAL_ENTITY = "Tuenx Technologies Pvt. Ltd."
export const LEGAL_VENTURE = "Gaphatch"
export const SUPPORT_EMAIL = "hello@vespor.app"
/**
 * Effective date shown on every policy. Derived from the launch label rather
 * than written out, so moving the launch cannot leave the policies claiming to
 * bind students from a day the service did not exist — the drift that left
 * these pages reading "August 1" after launch moved to the 10th.
 *
 * FREEZE THIS THE DAY WE GO LIVE. Once a real user has accepted a policy on a
 * given date, that date is a fact about an agreement, not a display value: a
 * later revision needs its own literal date, not one that moves under them.
 */
export const LEGAL_EFFECTIVE = LAUNCH_LABEL

interface LegalLayoutProps {
  /** Small mono kicker above the title, e.g. "Legal // Privacy". */
  kicker: string
  title: string
  /** Optional one-line summary under the title. */
  intro?: string
  /** Set false for non-dated pages. */
  dated?: boolean
  children: React.ReactNode
}

/** Shared chrome for the public legal pages — a console document: the site
 *  header/footer for consistency with the rest of the marketing site, and the
 *  prose framed as a single instrument panel with mono section markers. */
export function LegalLayout({
  kicker,
  title,
  intro,
  dated = true,
  children,
}: LegalLayoutProps) {
  return (
    <main className="relative flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      {/* Hero — document header */}
      <section className="relative overflow-hidden">
        <div className="safe-top relative mx-auto w-full max-w-3xl px-4 pb-8 pt-16 sm:px-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
            {kicker}
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {title}
          </h1>
          {intro && <p className="mt-3 text-muted-foreground">{intro}</p>}
          {dated && (
            <StatusLamp
              tone="idle"
              pulse={false}
              label={`EFFECTIVE ${LEGAL_EFFECTIVE.toUpperCase()} // ${LEGAL_ENTITY.toUpperCase()}`}
              className="mt-4"
            />
          )}
        </div>
      </section>

      {/* Document body — one instrument panel, numbered mono sections */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
          <Reveal>
            <div className="panel rounded-xl p-6 sm:p-8">
              <div
                className="
                  space-y-9 text-sm leading-relaxed
                  [&_h2]:mb-3 [&_h2]:flex [&_h2]:items-baseline [&_h2]:gap-3
                  [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-foreground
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
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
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
        <span className="label-mono text-primary">
          {String(n).padStart(2, "0")}
        </span>
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}
