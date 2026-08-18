"use client"

import { useState } from "react"
import { calculateBunk } from "@/lib/attendance/bunk-calculator"
import { cn } from "@/lib/utils"

export function HeroBunkWidget() {
  const [attended, setAttended] = useState(28)
  const [total, setTotal] = useState(36)
  const threshold = 75

  const safeTotal = Math.max(total, 1)
  const safeAttended = Math.min(attended, safeTotal)
  const result = calculateBunk(safeAttended, safeTotal, threshold)
  const isSafe = result.percentage >= threshold

  return (
    <div className="relative mx-auto w-full max-w-sm rotate-[1.5deg] select-none sm:rotate-2">
      <div className="rounded-lg border border-border bg-surface p-6 text-foreground shadow-[0_18px_50px_-15px_hsl(var(--foreground)/0.35)] sm:p-7">
        <div className="flex items-center justify-between">
          <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Attendance slip
          </span>
          <span className="rounded-sm bg-secondary/10 px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wide text-secondary">
            Live demo
          </span>
        </div>

        <div className="perforation mt-4" />

        <div className="mt-6 flex items-end justify-between gap-4">
          <div>
            <p className="font-display text-6xl font-extrabold leading-none tabular-nums">
              {result.percentage.toFixed(0)}
              <span className="text-2xl text-muted-foreground">%</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {safeAttended} of {safeTotal} classes attended
            </p>
          </div>
          <div
            className={cn(
              "flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 font-display text-lg font-extrabold",
              isSafe
                ? "border-tertiary text-tertiary"
                : "border-secondary text-secondary"
            )}
          >
            {isSafe ? "✓" : "!"}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <label className="block">
            <span className="mb-1.5 flex justify-between text-xs font-medium text-muted-foreground">
              <span>Classes attended</span>
              <span className="tabular-nums text-foreground">{safeAttended}</span>
            </span>
            <input
              type="range"
              min={0}
              max={safeTotal}
              value={safeAttended}
              onChange={(e) => setAttended(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-primary"
              aria-label="Classes attended"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 flex justify-between text-xs font-medium text-muted-foreground">
              <span>Classes held so far</span>
              <span className="tabular-nums text-foreground">{safeTotal}</span>
            </span>
            <input
              type="range"
              min={5}
              max={60}
              value={total}
              onChange={(e) => setTotal(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-secondary"
              aria-label="Total classes held"
            />
          </label>
        </div>

        <div className="perforation mt-6" />

        <p className="mt-4 font-serif-accent text-lg italic leading-snug text-foreground">
          {isSafe
            ? `You can skip ${result.canBunk} more and stay above ${threshold}%.`
            : `Attend the next ${result.mustAttend} in a row to climb back to ${threshold}%.`}
        </p>
      </div>

      {/* pinned-note shadow accent */}
      <div
        aria-hidden
        className="absolute -right-2 -top-2 h-6 w-6 rotate-45 rounded-sm bg-secondary/80 shadow-md sm:-right-3 sm:-top-3"
      />
    </div>
  )
}
