import { cn } from "@/lib/utils"

// The tick strip's compact cousin. TickStrip resolves individual classes;
// this reads at a glance where that resolution would be noise — list rows,
// cards, headline stats. Fill is the percentage, the pin is the requirement
// (the same `--tick-threshold` token TickStrip's marker cell uses, so the two
// read as one visual family), and colour is the safe/caution/critical band.
//
// Decorative by design — every caller pairs this with the words that carry
// the same fact (marginSentence / summary.margin), so a screen reader or a
// colour-blind reader never depends on the bar alone.

type MeterState = "safe" | "caution" | "critical" | "none"

const FILL_CLASS: Record<MeterState, string> = {
  safe: "bg-safe",
  caution: "bg-caution",
  critical: "bg-critical",
  // No requirement, or nothing counted yet — neutral, not a colour verdict.
  none: "bg-muted-foreground/30",
}

export function MarginMeter({
  percentage,
  threshold,
  state,
  size = "md",
  className,
}: {
  /** null before any class is held — renders as an empty track, never 0%. */
  percentage: number | null
  /** null when the institution sets no requirement — pin is hidden. */
  threshold: number | null
  state: MeterState
  size?: "sm" | "md"
  className?: string
}) {
  const fillPct =
    percentage === null ? 0 : Math.max(0, Math.min(100, percentage))
  const pinPct =
    threshold === null ? null : Math.max(0, Math.min(100, threshold))

  return (
    <div
      aria-hidden
      className={cn(
        "relative w-full",
        size === "sm" ? "h-1.5" : "h-2",
        className
      )}
    >
      <div className="absolute inset-0 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-out",
            FILL_CLASS[state]
          )}
          style={{ width: `${fillPct}%` }}
        />
      </div>
      {pinPct !== null ? (
        <span
          className="absolute -top-[3px] -bottom-[3px] w-px rounded-full bg-tick-threshold"
          style={{ left: `${pinPct}%` }}
        />
      ) : null}
    </div>
  )
}
