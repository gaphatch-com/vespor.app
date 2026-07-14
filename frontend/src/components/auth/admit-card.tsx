import { type ReactNode } from "react"
import { LogoMark } from "@/components/brand/logo"
import { cn } from "@/lib/utils"

/**
 * The auth surface, styled as a college **admit card / hall ticket** — the
 * document a student presents to enter the examination hall. Signing in is
 * exactly that gesture, so the metaphor carries the page instead of decorating
 * it: a serial number, an issue stamp, a perforated stub, and the "candidate
 * particulars" panel where the Clerk form (or its fallback) sits.
 *
 * Presentational only (no hooks) so it can render on the server and still show
 * its full frame when auth is not configured — the form area just holds a
 * different child.
 */
interface AdmitCardProps {
  /** Small uppercase document label, e.g. "Admit card". */
  kicker: string
  /** Coral issue-stamp text, e.g. "Session 2026". */
  stamp: string
  /** Serial-number string rendered in mono, e.g. "VSP·26·ENTRY". */
  serial: string
  /** Headline; `accent` is set in the serif italic. */
  title: ReactNode
  accent: string
  /** One-line supporting sentence under the title. */
  subtitle: string
  /** The form area — Clerk widget or fallback. */
  children: ReactNode
}

export function AdmitCard({
  kicker,
  stamp,
  serial,
  title,
  accent,
  subtitle,
  children,
}: AdmitCardProps) {
  return (
    <div className="relative w-full max-w-md">
      {/* Ambient issue-desk glow behind the ticket */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[28px] opacity-70 blur-2xl vespor-spotlight"
      />

      <div className="admit-guilloche relative overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_18px_60px_-32px_rgba(0,0,0,0.55)]">
        {/* Coral counterfoil edge — the tearable stub down the left */}
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 z-[1] w-1.5 bg-gradient-to-b from-primary via-secondary to-primary"
        />

        <div className="relative z-[1] pl-7 pr-6 py-7 sm:pl-8 sm:pr-8 sm:py-8">
          {/* Header: document label + issue stamp */}
          <div className="flex items-start justify-between gap-3">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              {kicker}
            </span>
            <span className="vespor-stamp-in inline-flex -rotate-2 items-center rounded-[4px] border border-primary/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
              {stamp}
            </span>
          </div>

          {/* Serial row: mono serial + the ticket-stub mark */}
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] tabular-nums tracking-[0.16em] text-muted-foreground">
              Serial&nbsp;·&nbsp;{serial}
            </span>
            <LogoMark size={22} aria-hidden />
          </div>

          {/* Title */}
          <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight tracking-tight text-foreground">
            {title} <span className="font-serif-accent italic font-normal">{accent}</span>
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>

          {/* Perforated tear line between header and particulars */}
          <div className="perforation my-6" />

          {/* Candidate particulars — the form lives here */}
          {children}
        </div>
      </div>

      {/* Counter notice under the ticket */}
      <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground/70">
        Vespor · Academic second brain
      </p>
    </div>
  )
}

/** Small helper for a labelled field-note row inside the particulars area. */
export function TicketNote({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <p className={cn("text-center text-sm text-muted-foreground", className)}>{children}</p>
  )
}
