"use client"

import { useRef, useState } from "react"
import { calculateBunk } from "@/lib/attendance/bunk-calculator"
import { Gauge } from "@/components/control/gauge"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"

const THRESHOLD = 75

/**
 * The landing page's wide bunk-calculator card: sliders + stat wells on the
 * left, the big live gauge on the right. Same calculateBunk + Gauge as the
 * real /attendance page, so the demo is honest — this is the site's best
 * asset and the arithmetic is production code, not a mock.
 */
export function BunkCalculatorWide() {
  const [attended, setAttended] = useState(28)
  const [total, setTotal] = useState(36)
  const card = useRef<HTMLDivElement>(null)

  // Gentle 3D pointer tilt. Skipped for reduced-motion and touch, where
  // there is no pointer to follow.
  const tiltEnabled = () =>
    typeof window !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !window.matchMedia("(pointer: coarse)").matches

  const onMove = (e: React.MouseEvent) => {
    const el = card.current
    if (!el || !tiltEnabled()) return
    const r = el.getBoundingClientRect()
    const dx = (e.clientX - r.left) / r.width - 0.5
    const dy = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = `rotateY(${dx * 5}deg) rotateX(${dy * -5}deg)`
  }

  const onLeave = () => {
    const el = card.current
    if (el) el.style.transform = "rotateY(0deg) rotateX(0deg)"
  }

  const safeTotal = Math.max(total, 1)
  const safeAttended = Math.min(attended, safeTotal)
  const result = calculateBunk(safeAttended, safeTotal, THRESHOLD)
  const isSafe = result.percentage >= THRESHOLD
  const tone: LampTone = isSafe ? "safe" : "danger"

  return (
    <div style={{ perspective: "1400px" }}>
      <div
        ref={card}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className="panel overflow-hidden rounded-xl"
        style={{ transition: "transform var(--dur-base) var(--ease-out)" }}
      >
        {/* window chrome */}
        <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-3">
          <span aria-hidden className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-tertiary/70" />
          </span>
          <span className="flex-1 text-center font-mono text-xs text-muted-foreground">
            vespor · attendance
          </span>
          <StatusLamp tone={tone} label={isSafe ? "Safe" : "At risk"} />
        </div>

        <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-2 md:items-center">
          {/* Left: sliders + stat wells */}
          <div className="space-y-6">
            <label className="block">
              <span className="mb-2 flex justify-between text-sm text-muted-foreground">
                <span>Classes attended</span>
                <span className="readout font-semibold text-foreground">
                  {safeAttended}
                </span>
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
              <span className="mb-2 flex justify-between text-sm text-muted-foreground">
                <span>Classes held</span>
                <span className="readout font-semibold text-foreground">
                  {safeTotal}
                </span>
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

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-lg border border-border bg-background px-4 py-3">
                <p className="readout font-display text-2xl font-bold text-primary">
                  {isSafe ? result.canBunk : result.mustAttend}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {isSafe ? "Classes you can skip" : "Must attend to recover"}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background px-4 py-3">
                <p className="readout font-display text-2xl font-bold">
                  {THRESHOLD}%
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  College minimum
                </p>
              </div>
            </div>
          </div>

          {/* Right: big gauge + verdict pill */}
          <div className="relative flex flex-col items-center gap-5">
            <Gauge
              value={result.percentage}
              caption="Overall attendance"
              size={220}
            />
            <span className="rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-center text-sm text-foreground">
              {isSafe ? (
                <>
                  Skip{" "}
                  <span className="font-semibold text-primary">
                    {result.canBunk}
                  </span>{" "}
                  more and stay above {THRESHOLD}%.
                </>
              ) : (
                <>
                  Attend the next{" "}
                  <span className="font-semibold text-primary">
                    {result.mustAttend}
                  </span>{" "}
                  to recover.
                </>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
