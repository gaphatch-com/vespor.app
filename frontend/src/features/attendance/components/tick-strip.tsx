import { cn } from "@/lib/utils"
import type { AttendanceSummary } from "@/lib/attendance/bunk-calculator"

// One cell per class held: filled = attended, empty = missed, pending = marked
// but not yet counted. The marker sits where the requirement falls, so "am I
// above the line" is a spatial question rather than an arithmetic one — the
// same fact the percentage and the margin sentence carry, in a third form.

type Props = {
  summary: AttendanceSummary
  /** Sessions already answered this session but not yet reflected in `summary`. */
  pending?: number
  className?: string
}

// Past this many classes the individual cells stop being legible and the strip
// becomes a bar. Better to show a truthful bar than an unreadable comb.
const MAX_CELLS = 60

export function TickStrip({ summary, pending = 0, className }: Props) {
  const { attended, total, requiredPct } = summary
  const missed = Math.max(0, total - attended)

  if (total === 0 && pending === 0) {
    return (
      <div
        className={cn("text-xs text-muted-foreground", className)}
        role="presentation"
      >
        No classes held yet
      </div>
    )
  }

  const cells: ("filled" | "missed" | "pending")[] = [
    ...Array<"filled">(attended).fill("filled"),
    ...Array<"missed">(missed).fill("missed"),
    ...Array<"pending">(Math.max(0, pending)).fill("pending"),
  ].slice(0, MAX_CELLS)

  // Cells needed to sit exactly on the requirement.
  const thresholdAt =
    requiredPct === null ? null : Math.ceil((requiredPct / 100) * total)

  const label =
    requiredPct === null
      ? `${attended} of ${total} classes attended`
      : `${attended} of ${total} classes attended, ${requiredPct}% required`

  return (
    <div
      className={cn("flex items-end gap-[2px]", className)}
      role="img"
      aria-label={label}
    >
      {cells.map((kind, i) => (
        <span
          key={i}
          className={cn(
            "h-4 w-[3px] shrink-0 rounded-[1px]",
            kind === "filled" && "bg-tick-filled",
            kind === "missed" && "bg-tick-empty",
            kind === "pending" && "bg-tick-pending",
            // The threshold marker rides the cell it lands on rather than
            // sitting between cells, so it stays visible at any strip length.
            thresholdAt !== null &&
              i + 1 === thresholdAt &&
              "h-6 ring-1 ring-tick-threshold"
          )}
        />
      ))}
      {total > MAX_CELLS && (
        <span className="ml-1.5 shrink-0 text-[10px] tabular-nums text-muted-foreground">
          +{total - MAX_CELLS}
        </span>
      )}
    </div>
  )
}
