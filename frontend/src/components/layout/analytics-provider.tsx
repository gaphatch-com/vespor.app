"use client"

import { useEffect } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { initAnalytics, capturePageview } from "@/lib/integrations/analytics"

// Initialises PostHog (guarded) and captures a pageview on every route change.
// Client-side Sentry init also lives here, guarded by the public DSN.
export function AnalyticsProvider() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    initAnalytics()
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      import("@sentry/nextjs").then((Sentry) => {
        Sentry.init({
          dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
          tracesSampleRate: 0.1,
          environment: process.env.NEXT_PUBLIC_VERCEL_ENV || "development",
        })
      })
    }
  }, [])

  useEffect(() => {
    if (!pathname) return
    const qs = searchParams?.toString()
    capturePageview(pathname + (qs ? `?${qs}` : ""))
  }, [pathname, searchParams])

  return null
}
