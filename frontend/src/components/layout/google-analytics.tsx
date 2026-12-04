"use client"

import Script from "next/script"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

const productionOrigin = "https://vespor.app"
const measurementId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID
const enabled =
  process.env.NEXT_PUBLIC_VERCEL_ENV === "production" &&
  Boolean(measurementId && /^G-[A-Z0-9]+$/.test(measurementId))

const publicPages = new Set([
  "/",
  "/contact",
  "/faq",
  "/privacy",
  "/refund",
  "/support",
  "/terms",
  "/waitlist",
])

type AnalyticsWindow = Window & {
  dataLayer?: unknown[]
  [disableFlag: `ga-disable-${string}`]: boolean | undefined
}

export function GoogleAnalytics() {
  const pathname = usePathname()
  const [loadTag, setLoadTag] = useState(false)
  const [tagReady, setTagReady] = useState(false)
  const configured = useRef(false)
  const previousPath = useRef<string | null>(null)

  useEffect(() => {
    if (
      !enabled ||
      window.location.origin !== productionOrigin ||
      !pathname ||
      !publicPages.has(pathname)
    ) {
      previousPath.current = null
      return
    }
    if (previousPath.current === pathname) return

    const browser = window as AnalyticsWindow
    browser.dataLayer ??= []
    function gtag(...args: unknown[]): void
    function gtag() {
      // Google tag commands use an Arguments object in the shared data layer.
      // eslint-disable-next-line prefer-rest-params
      browser.dataLayer?.push(arguments)
    }

    const page_location = productionOrigin + pathname
    const page_referrer = previousPath.current
      ? productionOrigin + previousPath.current
      : ""
    if (!configured.current) {
      configured.current = true
      browser[`ga-disable-${measurementId}`] = true
      // The loader consumes this queue as soon as it executes.
      gtag("js", new Date())
      gtag("set", { send_page_view: false, page_location, page_referrer })
      gtag("config", measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location,
        page_referrer,
      })
    }
    if (!tagReady) {
      setLoadTag(true)
      return
    }

    // The destination can emit a bootstrap view while the loader initializes.
    browser[`ga-disable-${measurementId}`] = false
    gtag("set", { page_location, page_referrer })
    gtag("event", "page_view", {
      page_location,
      page_referrer,
      send_to: measurementId,
    })
    previousPath.current = pathname
  }, [pathname, tagReady])

  if (!loadTag) return null

  return (
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
      strategy="afterInteractive"
      referrerPolicy="origin"
      onReady={() => setTagReady(true)}
    />
  )
}
