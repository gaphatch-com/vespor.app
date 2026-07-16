"use client"

import { useEffect, useState } from "react"
import { CountUp } from "@/components/control/count-up"
import { cn } from "@/lib/utils"

const POLL_MS = 30_000
const FLOOR = 10 // below this, absence reads worse than silence

/**
 * Live waitlist signup count — fetches on mount and refreshes every 30s, so
 * the number climbs on its own while the page is open. Renders nothing until
 * the count loads (and nothing at all under the floor), so it can be dropped
 * inline anywhere without a loading state.
 */
export function WaitlistCount({
  suffix = "students in line",
  className,
}: {
  suffix?: string
  className?: string
}) {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await fetch("/api/waitlist")
        if (!res.ok) return
        const data = (await res.json()) as { count?: number }
        if (!cancelled && typeof data.count === "number") setCount(data.count)
      } catch {
        // social proof is optional — fail silent
      }
    }

    load()
    const id = setInterval(load, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [])

  if (count === null || count < FLOOR) return null

  return (
    <span className={cn("whitespace-nowrap", className)}>
      <CountUp value={count} className="readout font-semibold" /> {suffix}
    </span>
  )
}
