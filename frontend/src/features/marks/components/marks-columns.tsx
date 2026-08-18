import type { MarksColumn } from "@/features/marks/marks"

// Internal vs external, side by side, plus the total.
//
// The total deliberately stays blank until both halves are graded. Showing
// 34/100 the day internals close — before the exam has been sat — reads as a
// failing grade rather than an incomplete one.

function Col({
  label,
  col,
  awaiting,
}: {
  label: string
  col: MarksColumn
  awaiting: string
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {col.marks === null ? (
        <span className="text-sm text-muted-foreground">{awaiting}</span>
      ) : (
        <>
          <span className="font-display text-xl font-semibold tabular-nums text-foreground">
            {col.marks}
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              / {col.max}
            </span>
          </span>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {col.scoredRaw}/{col.availableRaw} raw · {col.gradedCount} graded
          </span>
        </>
      )}
    </div>
  )
}

export function MarksColumns({
  internal,
  external,
  totalMarks,
  totalMax,
  totalPercent,
}: {
  internal: MarksColumn
  external: MarksColumn
  totalMarks: number | null
  totalMax: number | null
  totalPercent: number | null
}) {
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border p-3">
      <div className="grid grid-cols-2 gap-4">
        <Col label="Internal / CIE" col={internal} awaiting="Nothing graded" />
        <Col label="External / SEE" col={external} awaiting="Exam not graded" />
      </div>
      <div className="flex items-baseline justify-between border-t border-border pt-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Total
        </span>
        {totalMarks === null ? (
          <span className="text-xs text-muted-foreground">after the exam</span>
        ) : (
          <span className="text-sm font-semibold tabular-nums text-foreground">
            {totalMarks} / {totalMax}
            <span className="ml-2 font-normal text-muted-foreground">
              {totalPercent}%
            </span>
          </span>
        )}
      </div>
      {/* How full the bar is, not how it compares to a requirement — a plain
          fill, not a safe/caution/critical band (that vocabulary belongs to
          attendance, which actually has a threshold to clear). */}
      {totalPercent !== null ? (
        <div
          aria-hidden
          className="h-1 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-out"
            style={{ width: `${Math.min(100, Math.max(0, totalPercent))}%` }}
          />
        </div>
      ) : null}
    </div>
  )
}
