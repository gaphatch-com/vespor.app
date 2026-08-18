"use client"

import type { LibraryItem } from "@/features/library/hooks/use-library-items"
import { dueBadge, estimateFine } from "@/features/library/library-items"

/**
 * Three numbers about what you are holding. Replaces the deleted StatCard —
 * same information, the one panel voice, tabular numerals so the figures line
 * up column-wise instead of dancing as they change.
 *
 * Colour reinforces, never carries: the label still reads "Overdue" and the
 * number still reads 0 or more, so nothing is lost without it.
 */
export function LibraryStats({ borrowed }: { borrowed: LibraryItem[] }) {
  const overdue = borrowed.filter(
    (i) => dueBadge(i.status, i.dueDate) === "overdue"
  ).length
  const fines = borrowed.reduce(
    (sum, i) => sum + estimateFine(i.dueDate, i.fineRatePerDay, i.returnedDate),
    0
  )

  const stats = [
    { label: "Borrowed", value: String(borrowed.length), tone: "" },
    {
      label: "Overdue",
      value: String(overdue),
      tone: overdue > 0 ? "text-critical" : "",
    },
    {
      label: "Est. fines",
      value: `₹${fines.toFixed(2)}`,
      tone: fines > 0 ? "text-caution" : "",
    },
  ]

  return (
    <div className="grid grid-cols-3 gap-3">
      {stats.map((s) => (
        <div key={s.label} className="panel rounded-xl px-4 py-3">
          <p className="label-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            {s.label}
          </p>
          <p
            className={`mt-1 font-display text-2xl font-semibold tabular-nums text-foreground ${s.tone}`}
          >
            {s.value}
          </p>
        </div>
      ))}
    </div>
  )
}
