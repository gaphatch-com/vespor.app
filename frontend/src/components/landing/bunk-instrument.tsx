"use client"

import { useState } from "react"
import { calculateBunk } from "@/lib/bunk-calculator"
import { Gauge } from "@/components/control/gauge"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"

const THRESHOLD = 75

/**
 * The hero's signature instrument — a live bunk-calculator gauge the visitor
 * can drag. Reuses the same Gauge + calculateBunk logic that powers the real
 * /attendance page, so the demo is honest: whatever it shows is what the
 * product actually computes.
 */
export function BunkInstrument() {
  const [attended, setAttended] = useState(28)
  const [total, setTotal] = useState(36)

  const safeTotal = Math.max(total, 1)
  const safeAttended = Math.min(attended, safeTotal)
  const result = calculateBunk(safeAttended, safeTotal, THRESHOLD)
  const isSafe = result.percentage >= THRESHOLD
  const tone: LampTone = isSafe ? "safe" : "danger"

  return (
    <div className="warm-shadow-lg mx-auto w-full max-w-sm overflow-hidden rounded-xl border border-border bg-card">
      {/* App-window chrome — the hero mockup framing */}
      <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
        <span aria-hidden className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-tertiary/70" />
        </span>
        <span className="flex-1 text-center text-xs font-medium text-muted-foreground">
          vespor · attendance
        </span>
        <StatusLamp tone={tone} label={isSafe ? "Safe" : "At risk"} />
      </div>
      <div className="flex flex-col items-center gap-5 p-5 sm:p-6">
      <Gauge value={result.percentage} caption="Overall attendance" size={196} />

      <p className="text-center text-sm text-muted-foreground">
        {isSafe ? (
          <>
            Skip{" "}
            <span className="readout font-semibold text-foreground">
              {result.canBunk}
            </span>{" "}
            more and stay above {THRESHOLD}%.
          </>
        ) : (
          <>
            Attend the next{" "}
            <span className="readout font-semibold text-foreground">
              {result.mustAttend}
            </span>{" "}
            in a row to recover.
          </>
        )}
      </p>

      <div className="w-full space-y-4">
        <label className="block">
          <span className="mb-1.5 flex justify-between text-xs font-medium text-muted-foreground">
            <span>Attended</span>
            <span className="readout text-foreground">{safeAttended}</span>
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
            <span>Classes held</span>
            <span className="readout text-foreground">{safeTotal}</span>
          </span>
          <input
            type="range"
            min={5}
            max={60}
            value={total}
            onChange={(e) => setTotal(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-primary"
            aria-label="Total classes held"
          />
        </label>
      </div>

      <p className="text-xs font-medium text-muted-foreground">
        Try it — drag the sliders to test your own numbers.
      </p>
      </div>
    </div>
  )
}
