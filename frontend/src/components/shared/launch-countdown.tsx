"use client"

import { useEffect, useRef, useState } from "react"
import { LAUNCH_DATE } from "@/features/marketing/marketing"
import { cn } from "@/lib/utils"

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
function DigitSlot({
  value,
  label,
  compact,
}: {
  value: string
  label: string
  compact?: boolean
}) {
  const [tick, setTick] = useState(0)
  const prevRef = useRef(value)

  useEffect(() => {
    if (prevRef.current !== value) {
      prevRef.current = value
      setTick((t) => t + 1)
    }
  }, [value])

  return (
    <div
      className={cn("flex flex-col items-center", compact ? "gap-1" : "gap-2")}
    >
      <div className="flex items-center gap-[3px]">
        {value.split("").map((d, i) => (
          <div
            key={`${i}`}
            className={cn(
              "flex items-center justify-center rounded-[6px] border border-border bg-muted shadow-xs",
              compact
                ? "h-[34px] w-[24px]"
                : "h-[50px] w-[32px] sm:h-[84px] sm:w-[54px]"
            )}
          >
            <span
              key={`${i}-${tick}`}
              className={cn(
                "vespor-flap-inner font-display font-semibold tabular-nums leading-none text-foreground",
                compact ? "text-base" : "text-2xl sm:text-4xl"
              )}
            >
              {d}
            </span>
          </div>
        ))}
      </div>
      <span
        className={cn(
          "font-display font-semibold uppercase tracking-[0.18em] text-muted-foreground",
          compact ? "text-[8px]" : "text-[10px]"
        )}
      >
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
export function LaunchCountdown({
  className,
  compact = false,
}: {
  className?: string
  /** Small inline variant — tiny tiles, for under CTAs/cards. */
  compact?: boolean
}) {
  const [countdown, setCountdown] = useState<Countdown | null>(null)

  useEffect(() => {
    setCountdown(calcCountdown())
    const interval = setInterval(() => setCountdown(calcCountdown()), 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div
      className={cn(
        "flex justify-center",
        compact ? "gap-1.5" : "gap-2 sm:gap-4",
        className
      )}
    >
      <DigitSlot
        value={countdown ? pad(countdown.days) : "--"}
        label="Days"
        compact={compact}
      />
      <DigitSlot
        value={countdown ? pad(countdown.hours) : "--"}
        label="Hours"
        compact={compact}
      />
      <DigitSlot
        value={countdown ? pad(countdown.minutes) : "--"}
        label="Minutes"
        compact={compact}
      />
      <DigitSlot
        value={countdown ? pad(countdown.seconds) : "--"}
        label="Seconds"
        compact={compact}
      />
    </div>
  )
}
