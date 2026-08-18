"use client"

import { useState } from "react"
import { Gauge } from "@/components/control/gauge"
import type { LampTone } from "@/components/control/status-lamp"
import { calculateBunk } from "@/lib/attendance/bunk-calculator"
import { cn } from "@/lib/utils"

export function BunkCalculator({
  attended,
  total,
  threshold,
  onThresholdCommit,
}: {
  attended: number
  total: number
  threshold: number
  onThresholdCommit?: (value: number) => void
}) {
  const [localThreshold, setLocalThreshold] = useState(threshold)
  const result = calculateBunk(attended, total, localThreshold)

  const [whatIf, setWhatIf] = useState(1)
  const projected = result.projectedPercentage(whatIf)

  const hasData = total > 0
  const healthy = hasData && result.percentage >= localThreshold
  const tone: LampTone = !hasData ? "idle" : healthy ? "safe" : "danger"
  const statusLabel = !hasData
    ? "No data"
    : healthy
      ? "Safe to bunk"
      : "Attend more"

  return (
    <div className="flex flex-col items-center gap-6">
      <Gauge
        value={result.percentage}
        hasData={hasData}
        caption={hasData ? `${attended} of ${total} attended` : "No records"}
        statusLabel={statusLabel}
        tone={tone}
        size={220}
      />

      {hasData ? (
        <div
          className={cn(
            "w-full rounded-md border px-4 py-3 text-center",
            healthy
              ? "border-tertiary/30 bg-tertiary/10"
              : "border-destructive/30 bg-destructive/10"
          )}
        >
          {healthy ? (
            <p className="text-sm text-foreground">
              You can skip{" "}
              <span className="readout text-lg font-semibold text-tertiary">
                {result.canBunk}
              </span>{" "}
              more {result.canBunk === 1 ? "class" : "classes"} and stay above{" "}
              {localThreshold}%.
            </p>
          ) : (
            <p className="text-sm text-foreground">
              Attend{" "}
              <span className="readout text-lg font-semibold text-destructive">
                {result.mustAttend}
              </span>{" "}
              more {result.mustAttend === 1 ? "class" : "classes"} to reach{" "}
              {localThreshold}%.
            </p>
          )}
        </div>
      ) : (
        <p className="text-center text-sm text-muted-foreground">
          Mark a few classes to see your bunk status.
        </p>
      )}

      {/* Threshold slider */}
      <div className="w-full">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">
            Minimum required
          </span>
          <span className="readout text-sm font-semibold text-foreground">
            {localThreshold}%
          </span>
        </div>
        <input
          type="range"
          min={50}
          max={90}
          step={5}
          value={localThreshold}
          onChange={(e) => setLocalThreshold(Number(e.target.value))}
          onMouseUp={() => onThresholdCommit?.(localThreshold)}
          onTouchEnd={() => onThresholdCommit?.(localThreshold)}
          className="vespor-range h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-primary"
        />
      </div>

      {/* What-if */}
      {hasData ? (
        <div className="w-full rounded-md border border-border bg-muted/20 p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-muted-foreground">
              If I skip
            </span>
            <input
              type="number"
              min={0}
              value={whatIf}
              onChange={(e) => setWhatIf(Math.max(0, Number(e.target.value)))}
              className="readout w-16 rounded-md border border-border bg-transparent px-2 py-1 text-center text-sm"
            />
            <span className="text-xs font-medium text-muted-foreground">
              more →
            </span>
            <span
              className={cn(
                "readout font-semibold",
                projected >= localThreshold
                  ? "text-tertiary"
                  : "text-destructive"
              )}
            >
              {Math.round(projected)}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-[width] duration-300"
              style={{
                width: `${Math.min(100, Math.max(0, projected))}%`,
                background:
                  projected >= localThreshold
                    ? "hsl(var(--tertiary))"
                    : "hsl(var(--destructive))",
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
