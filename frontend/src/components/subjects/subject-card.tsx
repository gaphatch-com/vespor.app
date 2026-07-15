"use client"

import Link from "next/link"
import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { TiltCard } from "@/components/control/tilt-card"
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
  const color = subject.color ?? "#C96442"
  const mastery = Math.round(subject.masteryScore)

  return (
    <TiltCard max={4} className="h-full">
      <Panel className="group h-full" bodyClassName="p-4">
        {/* Signal strip — the subject's LED */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-[3px]"
          style={{ background: color, boxShadow: `0 0 10px ${color}` }}
        />

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/subjects/${subject.id}`}
              className="block truncate font-display text-base font-bold text-foreground hover:text-primary"
            >
              {subject.name}
            </Link>
            <p className="label-mono mt-1">{subject.code || "NO CODE"}</p>
          </div>
          <MasteryRing percent={mastery} color={color} size={40} />
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          {subject.creditHours ? (
            <span className="label-mono rounded border border-border px-2 py-1">
              {subject.creditHours} CREDITS
            </span>
          ) : (
            <span />
          )}
          <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
            <Button
              variant="ghost"
              size="icon"
              onClick={onEdit}
              aria-label="Edit subject"
              className="pressable h-8 w-8"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onDelete}
              aria-label="Delete subject"
              className="pressable h-8 w-8 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Panel>
    </TiltCard>
  )
}
