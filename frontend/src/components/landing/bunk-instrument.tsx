"use client"

import { useState } from "react"
import { calculateBunk } from "@/lib/bunk-calculator"
import { Panel } from "@/components/control/panel"
import { Gauge } from "@/components/control/gauge"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { TiltCard } from "@/components/control/tilt-card"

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
    <TiltCard max={7} className="mx-auto w-full max-w-sm">
      <Panel
        title="ATTENDANCE // LIVE SIM"
        scan
        headerRight={
          <StatusLamp tone={tone} label={isSafe ? "SAFE" : "AT RISK"} />
        }
        bodyClassName="flex flex-col items-center gap-5 p-5 sm:p-6"
      >
        <div className="grid-field rounded-md py-2">
          <Gauge value={result.percentage} caption="OVERALL" size={196} />
        </div>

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
            <span className="label-mono mb-1.5 flex justify-between">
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
            <span className="label-mono mb-1.5 flex justify-between">
              <span>Held so far</span>
              <span className="readout text-foreground">{safeTotal}</span>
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

        <p className="label-mono">Drag to simulate your own numbers</p>
      </Panel>
    </TiltCard>
  )
}
