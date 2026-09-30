/**
 * THE launch instant — single source. Both countdown components
 * (components/shared/launch-countdown.tsx, components/landing/countdown-mono.tsx)
 * import this and delete their local copies.
 */
export const LAUNCH_DATE = new Date("2026-10-15T00:00:00+05:30")

/**
 * The same instant in prose. Kept as literal strings rather than formatted from
 * LAUNCH_DATE at render time: `toLocaleDateString` resolves against the
 * *viewer's* timezone, so a student west of IST would read a different day than
 * the countdown is counting to, and server/client would disagree on first
 * paint. Move the date, move these two — they sit here so it is one edit.
 */
export const LAUNCH_LABEL = "October 15, 2026"
export const LAUNCH_LABEL_SHORT = "Oct 15"

/**
 * Pre-launch gate. Same expression middleware and the landing pages already
 * use: waitlist mode is ON unless the env var is exactly "false".
 * (NEXT_PUBLIC_ vars are inlined at build time — this must remain a static
 * property access, never process.env[dynamic].)
 */
export const WAITLIST_MODE = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"

export type PrimaryCta = { label: string; href: "/waitlist" | "/sign-up" }

/**
 * The one sign-up CTA every public surface renders. Flipping
 * NEXT_PUBLIC_WAITLIST_MODE at launch retargets all 12 pages at once —
 * no page may hardcode /sign-up or /waitlist as its primary CTA again.
 */
export function getPrimaryCta(): PrimaryCta {
  return WAITLIST_MODE
    ? { label: "Join the waitlist", href: "/waitlist" }
    : { label: "Get started free", href: "/sign-up" }
}
