"use client"

import Link from "next/link"
import { Pencil, Trash2 } from "lucide-react"
import { CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { NotchCard } from "@/components/ui/notch-card"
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
    <NotchCard
      size="sm"
      className="warm-shadow tilt-hover group relative overflow-hidden"
    >
      <div
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundColor: color }}
      />
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/subjects/${subject.id}`}
              className="block truncate font-display text-base font-bold text-foreground hover:text-primary hover:underline"
            >
              {subject.name}
            </Link>
            {subject.code ? (
              <p className="text-xs text-muted-foreground">{subject.code}</p>
            ) : null}
          </div>
          <MasteryRing percent={mastery} color={color} size={40} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          {subject.creditHours ? (
            <Badge variant="secondary">{subject.creditHours} credits</Badge>
          ) : (
            <span />
          )}
          <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
            <Button
              variant="ghost"
              size="icon"
              onClick={onEdit}
              aria-label="Edit subject"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onDelete}
              aria-label="Delete subject"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </NotchCard>
  )
}
