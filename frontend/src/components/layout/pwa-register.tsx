"use client"

import { useEffect } from "react"

// Registers the service worker in production so Vespor is installable as a PWA.
// (Skipped in development to avoid caching surprises during local dev.)
export function PWARegister() {
  useEffect(() => {
    if (
      process.env.NODE_ENV === "production" &&
      typeof navigator !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // ignore — PWA install is a progressive enhancement
      })
    }
  }, [])

  return null
}
