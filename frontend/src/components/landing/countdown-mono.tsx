"use client"

import { useEffect, useState } from "react"

// August 1, 2026 at 00:00 IST — matches shared/launch-countdown.tsx.
const LAUNCH_DATE = new Date("2026-08-01T00:00:00+05:30")

function parts() {
  const diff = Math.max(0, LAUNCH_DATE.getTime() - Date.now())
  const s = Math.floor(diff / 1000)
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  }
}

/**
 * Inline mono countdown ("12d 04h 15m 30s") — the v2 landing's countdown
 * treatment (the tiled LaunchCountdown is used elsewhere). Ticks every second.
 */
export function CountdownMono({ className }: { className?: string }) {
  // Start null so SSR and the first client render agree (Date.now() differs
  // between them, which would otherwise be a hydration mismatch). Fill on mount.
  const [t, setT] = useState<ReturnType<typeof parts> | null>(null)

  useEffect(() => {
    setT(parts())
    const id = setInterval(() => setT(parts()), 1000)
    return () => clearInterval(id)
  }, [])

  const pad = (n: number) => String(n).padStart(2, "0")

  return (
    <span className={className}>
      {t ? `${t.d}d ${pad(t.h)}h ${pad(t.m)}m ${pad(t.s)}s` : " "}
    </span>
  )
}
