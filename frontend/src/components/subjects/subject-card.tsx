"use client"

import Link from "next/link"
import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { subjectColorVar } from "@/lib/subject-colors"
import type { Subject } from "@/hooks/use-subjects"

// No mastery signal here any more. `masteryScore` is `Float @default(0)` with
// zero write paths anywhere in the app, so every card would render an
// identical 0% — a fake metric that reads as failure on a brand-new subject.
// The dashboard's "Avg. mastery" tile, the subject hub's mastery gauge and
// WeaknessRadar were all removed for the same reason (spec §9).

export function SubjectCard({
  subject,
  onEdit,
  onDelete,
}: {
  subject: Subject
  onEdit: () => void
  onDelete: () => void
}) {
  // Through the token shim, so legacy hex and token keys both resolve to
  // hsl(var(--subject-N)) — theme-reactive, and no raw color is ever read.
  const color = subjectColorVar(subject.color)

  return (
    <div
      className="panel group flex h-full flex-col gap-4 rounded-xl border-l-[3px] p-4 transition-colors duration-150 hover:border-primary/30"
      style={{ borderLeftColor: color }}
    >
      <div className="min-w-0">
        <Link
          href={`/subjects/${subject.id}`}
          className="block truncate font-display text-base font-semibold text-foreground hover:text-primary"
        >
          {subject.name}
        </Link>
        <p className="mt-1 text-xs text-muted-foreground">
          {subject.code || "No code"}
        </p>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
        {subject.creditHours ? (
          <span className="text-xs text-muted-foreground">
            {subject.creditHours} credits
          </span>
        ) : (
          <span />
        )}
        <div className="flex gap-1 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={onEdit}
            aria-label="Edit subject"
            className="h-8 w-8"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label="Delete subject"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
