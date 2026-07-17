import { type ReactNode } from "react"
import { LogoMark } from "@/components/brand/logo"
import { StatusLamp } from "@/components/control/status-lamp"
import { cn } from "@/lib/utils"

/**
 * The auth surface, styled as an admit card — a kicker, a status lamp standing
 * in for the issue-stamp, a serial readout, and the "credentials" panel where
 * the Clerk form (or its fallback) sits.
 *
 * Copy here is sentence case, per the Ember rule that uppercase micro-eyebrows
 * are landing-class only. The `glow-primary`/`tick-corners`/`text-glow` classes
 * below are leftovers from the retired Control Room pass and are CSS no-ops —
 * they render nothing and are left dead deliberately.
 *
 * Presentational only (no hooks) so it can render on the server and still show
 * its full frame when auth is not configured — the form area just holds a
 * different child.
 */
interface AdmitCardProps {
  /** Small document label, e.g. "Welcome back". */
  kicker: string
  /** Status-lamp label, e.g. "Returning" / "New enrolment". */
  stamp: string
  /** Serial-number string rendered in mono, e.g. "VSP·26·ENTRY". */
  serial: string
  /** Headline; `accent` renders in the phosphor glow. */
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
      {/* Ambient phosphor glow behind the terminal */}
      <div
        aria-hidden
        className="glow-primary pointer-events-none absolute -inset-6 -z-10 rounded-[28px] opacity-60 blur-2xl"
      />

      <div className="panel tick-corners relative overflow-hidden rounded-md">
        {/* Header rail: mono kicker + live status lamp */}
        <header className="flex items-center justify-between gap-3 border-b border-border px-6 py-3 sm:px-8">
          <span className="label-mono">{kicker}</span>
          <StatusLamp tone="live" label={stamp} />
        </header>

        <div className="relative px-6 py-7 sm:px-8 sm:py-8">
          {/* Serial row */}
          <div className="flex items-center justify-between gap-3">
            <span className="label-mono">Serial · {serial}</span>
            <LogoMark size={22} aria-hidden />
          </div>

          {/* Title */}
          <h1 className="mt-5 font-display text-[26px] font-bold leading-tight tracking-tight text-foreground">
            {title}{" "}
            <span className="text-glow text-primary">{accent}</span>
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>

          <div className="my-6 border-t border-border" />

          {/* Credentials — the form lives here */}
          {children}
        </div>
      </div>

      {/* Console footnote */}
      <p className="label-mono mt-4 text-center">
        Vespor
      </p>
    </div>
  )
}

/** Small helper for a labelled field-note row inside the credentials area. */
export function TicketNote({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <p className={cn("text-center text-sm text-muted-foreground", className)}>{children}</p>
  )
}
