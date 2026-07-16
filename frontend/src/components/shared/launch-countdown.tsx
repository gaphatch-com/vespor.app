"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

// August 1, 2026 at 00:00 IST (UTC+5:30)
const LAUNCH_DATE = new Date("2026-08-01T00:00:00+05:30")

interface Countdown {
  days: number
  hours: number
  minutes: number
  seconds: number
}

function calcCountdown(): Countdown {
  const diff = Math.max(0, LAUNCH_DATE.getTime() - Date.now())
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  }
}

function pad(n: number): string {
  return n.toString().padStart(2, "0")
}

/** A single split-flap departure-board digit slot. */
function DigitSlot({ value, label }: { value: string; label: string }) {
  const [tick, setTick] = useState(0)
  const prevRef = useRef(value)

  useEffect(() => {
    if (prevRef.current !== value) {
      prevRef.current = value
      setTick((t) => t + 1)
    }
  }, [value])

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-[3px]">
        {value.split("").map((d, i) => (
          <div
            key={`${i}`}
            className="flex h-[50px] w-[32px] items-center justify-center rounded-[6px] border border-border bg-muted shadow-sm sm:h-[84px] sm:w-[54px]"
          >
            <span
              key={`${i}-${tick}`}
              className="vespor-flap-inner font-display text-2xl font-semibold tabular-nums leading-none text-foreground sm:text-4xl"
            >
              {d}
            </span>
          </div>
        ))}
      </div>
      <span className="font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </span>
    </div>
  )
}

/**
 * Split-flap departure-board countdown to the Vespor launch. Renders "--"
 * placeholders during SSR to avoid a hydration mismatch, then ticks each second.
 * Shared by /launching-soon and the marketing landing page.
 */
export function LaunchCountdown({ className }: { className?: string }) {
  const [countdown, setCountdown] = useState<Countdown | null>(null)

  useEffect(() => {
    setCountdown(calcCountdown())
    const interval = setInterval(() => setCountdown(calcCountdown()), 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className={cn("flex justify-center gap-2 sm:gap-4", className)}>
      <DigitSlot value={countdown ? pad(countdown.days) : "--"} label="Days" />
      <DigitSlot value={countdown ? pad(countdown.hours) : "--"} label="Hours" />
      <DigitSlot value={countdown ? pad(countdown.minutes) : "--"} label="Minutes" />
      <DigitSlot value={countdown ? pad(countdown.seconds) : "--"} label="Seconds" />
    </div>
  )
}
