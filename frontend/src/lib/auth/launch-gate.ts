/**
 * Pre-launch gate. ON unless `LAUNCH_GATE` is exactly "false" — the same shape
 * as NEXT_PUBLIC_WAITLIST_MODE, so a missing or mistyped var fails closed.
 *
 * While on, signed-in users who aren't in ADMIN_EMAILS are sent to
 * /launching-soon, from both middleware.ts and the root page. Launch day is
 * `LAUNCH_GATE=false` in Vercel + a redeploy — no code change (DEC-054).
 *
 * Server-only on purpose (no NEXT_PUBLIC_): only middleware and server
 * components read it.
 */
export function launchGateOn(): boolean {
  return process.env.LAUNCH_GATE !== "false"
}
