"use client"

import Link from "next/link"
import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MasteryRing } from "@/components/shared/mastery-ring"
import type { Subject } from "@/hooks/use-subjects"

export function SubjectCard({
  subject,
  onEdit,
  onDelete,
}: {
  subject: Subject
  onEdit: () => void
  onDelete: () => void
}) {
  const color = subject.color ?? "hsl(var(--primary))"
  const mastery = Math.round(subject.masteryScore)

  return (
    <div
      className="panel group flex h-full flex-col gap-4 rounded-xl border-l-[3px] p-4 transition-all duration-150 hover:-translate-y-px hover:border-primary/30"
      style={{ borderLeftColor: color }}
    >
      <div className="flex items-start justify-between gap-2">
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
        <MasteryRing percent={mastery} color={color} size={40} />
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
