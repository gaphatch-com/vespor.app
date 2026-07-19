"use client"

import { useEffect, useState } from "react"

const POLL_MS = 10_000

/**
 * Compact live waitlist count for the v2 landing (mono, inline). Preserves the
 * founder's live counter (DEC-022, base 9268) inside the v2 aesthetic — the big
 * "Join N others" block from the old hero isn't part of the v2 design.
 *
 * Renders nothing until the count loads, so it never flashes a zero.
 */
export function WaitlistCount({ className }: { className?: string }) {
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
        // count is decoration — fail silent
      }
    }
    load()
    const id = setInterval(load, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [])

  if (count === null) return null

  return (
    <span className={className}>
      <span className="text-foreground">{count.toLocaleString("en-US")}</span>{" "}
      already in line
    </span>
  )
}
