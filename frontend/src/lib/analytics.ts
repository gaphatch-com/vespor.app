"use client"

import posthog from "posthog-js"

// Product analytics via PostHog. Guarded — only initialises when the public key
// is set, so the app runs fine before analytics is wired up (BUILD_PLAN §5.9).

export function analyticsConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY)
}

let started = false
export function initAnalytics() {
  if (started || !analyticsConfigured() || typeof window === "undefined") return
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY as string, {
    api_host:
      process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    capture_pageview: false, // captured manually on route change
    person_profiles: "identified_only",
  })
  started = true
}

// Capture a product event (no-op until configured). Event names mirror
// docs/lifecycle/05-after-launch/METRICS_AND_KPIS.md.
export function capture(event: string, props?: Record<string, unknown>) {
  if (!analyticsConfigured()) return
  posthog.capture(event, props)
}

export function capturePageview(url: string) {
  if (!analyticsConfigured()) return
  posthog.capture("$pageview", { $current_url: url })
}
