"use client"

import { useState } from "react"
import { StatCard } from "@/components/shared/stat-card"
import { StatProgress } from "@/components/shared/stat-progress"
import { calculateBunk } from "@/lib/bunk-calculator"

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

  const healthy = result.percentage >= localThreshold
  const ringColor =
    result.percentage >= localThreshold
      ? "hsl(var(--tertiary))"
      : result.percentage >= localThreshold - 5
        ? "hsl(var(--secondary))"
        : "hsl(var(--destructive))"

  return (
    <div className="flex flex-col items-center gap-5">
      <StatCard
        variant="ring"
        percent={result.percentage}
        display={`${Math.round(result.percentage)}%`}
        caption={`${attended} / ${total} attended`}
        color={ringColor}
        size={168}
      />

      {total === 0 ? (
        <p className="text-center text-sm text-muted-foreground">
          Mark a few classes to see your bunk status.
        </p>
      ) : (
        <div
          className={`w-full rounded-lg border p-4 text-center ${
            healthy
              ? "border-tertiary/30 bg-tertiary/5"
              : "border-destructive/30 bg-destructive/5"
          }`}
        >
          {healthy ? (
            <p className="text-sm">
              ✅ You can bunk{" "}
              <span className="font-display text-lg font-extrabold text-tertiary">
                {result.canBunk}
              </span>{" "}
              more {result.canBunk === 1 ? "class" : "classes"} and stay above{" "}
              {localThreshold}%.
            </p>
          ) : (
            <p className="text-sm">
              ⚠️ Attend{" "}
              <span className="font-display text-lg font-extrabold text-destructive">
                {result.mustAttend}
              </span>{" "}
              more {result.mustAttend === 1 ? "class" : "classes"} to reach{" "}
              {localThreshold}%.
            </p>
          )}
        </div>
      )}

      {/* Threshold */}
      <div className="w-full">
        <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>Minimum required</span>
          <span className="font-medium text-foreground">{localThreshold}%</span>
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
          className="w-full accent-primary"
        />
      </div>

      {/* What-if */}
      {total > 0 ? (
        <div className="w-full rounded-lg bg-muted/50 p-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">If I bunk</span>
            <input
              type="number"
              min={0}
              value={whatIf}
              onChange={(e) => setWhatIf(Math.max(0, Number(e.target.value)))}
              className="w-16 rounded-md border border-border bg-transparent px-2 py-1 text-center text-sm"
            />
            <span className="text-muted-foreground">more →</span>
            <span
              className={`font-display font-bold ${
                projected >= localThreshold
                  ? "text-tertiary"
                  : "text-destructive"
              }`}
            >
              {Math.round(projected)}%
            </span>
          </div>
          <StatProgress
            value={projected}
            color={
              projected >= localThreshold
                ? "hsl(var(--tertiary))"
                : "hsl(var(--destructive))"
            }
            className="mt-2 h-1.5"
          />
        </div>
      ) : null}
    </div>
  )
}
