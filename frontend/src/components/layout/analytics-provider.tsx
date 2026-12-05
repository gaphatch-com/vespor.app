"use client"

import { useEffect } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { initAnalytics, capturePageview } from "@/lib/integrations/analytics"
import { sentryConfigured, sentryOptions } from "@/lib/integrations/sentry"

// Initialises PostHog (guarded) and captures a pageview on every route change.
// Client-side Sentry init also lives here, guarded by the public DSN.
export function AnalyticsProvider() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    initAnalytics()
    if (sentryConfigured()) {
      import("@sentry/nextjs").then((Sentry) => Sentry.init(sentryOptions()))
    }
  }, [])

  useEffect(() => {
    if (!pathname) return
    const qs = searchParams?.toString()
    capturePageview(pathname + (qs ? `?${qs}` : ""))
  }, [pathname, searchParams])

  return null
}
