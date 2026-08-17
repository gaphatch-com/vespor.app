"use client"

import type {
  ApplicationStage,
  InternshipApplication,
} from "@/features/placements/hooks/use-internship-applications"

// Same five stages and colours as the board's columns (REJECTED has no place
// in a funnel — it's an exit, not a stage the pipeline moves through).
const STAGES: {
  key: Exclude<ApplicationStage, "REJECTED" | "WITHDRAWN">
  label: string
  dot: string
  bar: string
}[] = [
  {
    key: "WISHLIST",
    label: "Wishlist",
    dot: "bg-muted-foreground",
    bar: "bg-muted-foreground/40",
  },
  { key: "APPLIED", label: "Applied", dot: "bg-primary", bar: "bg-primary" },
  { key: "OA", label: "OA", dot: "bg-warning", bar: "bg-warning" },
  {
    key: "INTERVIEW",
    label: "Interview",
    dot: "bg-warning",
    bar: "bg-warning/70",
  },
  { key: "OFFER", label: "Offer", dot: "bg-tertiary", bar: "bg-tertiary" },
]

/**
 * The board already sorts applications into columns, but six equal-width
 * columns read as a filing system, not a pipeline — nothing shows the shape
 * of where the applications actually are. This turns the same counts into a
 * proportional funnel bar, so "most of what I applied to is still sitting in
 * OA" is visible at a glance instead of requiring a column-by-column count.
 */
export function PipelineSummary({
  active,
}: {
  active: InternshipApplication[]
}) {
  const total = active.length
  if (total === 0) return null

  const counts = STAGES.map((s) => ({
    ...s,
    count: active.filter((a) => a.stage === s.key).length,
  }))
  const offers = counts.find((c) => c.key === "OFFER")?.count ?? 0
  const interviewing = counts.find((c) => c.key === "INTERVIEW")?.count ?? 0

  return (
    <div className="panel flex flex-col gap-3 rounded-xl p-5">
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{total}</span> active
        {interviewing > 0 ? `, ${interviewing} interviewing` : ""}
        {offers > 0 ? `, ${offers} offer${offers === 1 ? "" : "s"}` : ""}.
      </p>
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`Applications by stage: ${counts
          .filter((c) => c.count > 0)
          .map((c) => `${c.count} ${c.label}`)
          .join(", ")}`}
      >
        {counts.map((c) =>
          c.count > 0 ? (
            <div
              key={c.key}
              className={`h-full ${c.bar} transition-[width] duration-400`}
              style={{ width: `${(c.count / total) * 100}%` }}
            />
          ) : null
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {counts.map((c) => (
          <span
            key={c.key}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
            {c.label}
            <span className="readout tabular-nums text-foreground">
              {c.count}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}
