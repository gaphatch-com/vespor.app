"use client"

import { useId, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  formatGradeValue,
  suggestGrade,
  type GradeScale,
} from "@/features/marks/grade-scales"
import { cn } from "@/lib/utils"

// The published final grade. Entered by hand, never derived from assessments:
// moderation, curves and grace marks mean the published grade routinely differs
// from the arithmetic, and a GPA that argues with the transcript is worse than
// no GPA at all.
//
// The internals do get a vote — as a suggestion the student can accept in one
// tap or ignore entirely.

type Props = {
  scale: GradeScale
  gradeLetter: string | null
  basisPercent: number | null
  disabled?: boolean
  onSave: (letter: string | null, value: number | null) => Promise<void>
}

export function FinalGradePicker({
  scale,
  gradeLetter,
  basisPercent,
  disabled,
  onSave,
}: Props) {
  const [busy, setBusy] = useState(false)
  // One card per subject shares the scale, so scale-derived ids collided and
  // every label pointed at the first card's select. useId is per-instance.
  const selectId = useId()

  const current = scale.entries.find((e) => e.letter === gradeLetter) ?? null
  const suggestion =
    gradeLetter === null && basisPercent !== null
      ? suggestGrade(scale, basisPercent)
      : null

  async function save(letter: string | null) {
    const entry = scale.entries.find((e) => e.letter === letter) ?? null
    setBusy(true)
    try {
      await onSave(entry?.letter ?? null, entry?.value ?? null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the grade")
    } finally {
      setBusy(false)
    }
  }

  if (scale.entries.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        The {scale.name} scale has no letter grades — record the percentage in
        the assessments above.
      </p>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label
        className="text-xs font-medium text-muted-foreground"
        htmlFor={selectId}
      >
        Final grade
      </label>
      <select
        id={selectId}
        disabled={disabled || busy}
        value={gradeLetter ?? ""}
        onChange={(e) => save(e.target.value === "" ? null : e.target.value)}
        className={cn(
          "h-8 rounded-md border border-border bg-card px-2 text-sm text-foreground outline-hidden",
          "focus:border-primary focus:ring-1 focus:ring-primary",
          (disabled || busy) && "opacity-60"
        )}
      >
        <option value="">Not graded</option>
        {gradeLetter && !current ? (
          <option value={gradeLetter}>
            {gradeLetter} (stored · other scale)
          </option>
        ) : null}
        {scale.entries.map((e) => (
          <option key={e.letter} value={e.letter}>
            {e.letter} · {e.value}
          </option>
        ))}
      </select>

      {current ? (
        <span className="text-xs tabular-nums text-muted-foreground">
          {formatGradeValue(scale, current.value)}
        </span>
      ) : gradeLetter ? (
        // Letter not on this scale (orphan snapshot / scale deleted). Show the
        // stored letter and the assessment % rather than inventing a remap.
        <span className="text-xs tabular-nums text-muted-foreground">
          {gradeLetter}
          {basisPercent !== null ? ` · ${basisPercent.toFixed(1)}%` : ""}
        </span>
      ) : null}

      {suggestion ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => save(suggestion.letter)}
          className="border border-dashed border-border text-xs"
        >
          Internals suggest {suggestion.letter} — use it?
        </Button>
      ) : null}
    </div>
  )
}
