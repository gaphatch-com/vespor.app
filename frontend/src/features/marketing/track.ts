/** Fire-and-forget analytics for the public site. PostHog loads only when an
 *  event fires, so it never weighs on first paint; no-ops without keys. */
export function track(event: string, props?: Record<string, unknown>) {
  import("@/lib/integrations/analytics")
    .then((m) => m.capture(event, props))
    .catch(() => {})
}
