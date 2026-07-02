"use client"

import Link from "next/link"
import { Pencil, Trash2 } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
  const color = subject.color ?? "#3525cd"
  const mastery = Math.round(subject.masteryScore)

  return (
    <Card className="group relative overflow-hidden">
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
          <span
            className="h-8 w-8 shrink-0 rounded-lg"
            style={{ backgroundColor: `${color}1a` }}
            aria-hidden
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
            <span>Mastery</span>
            <span>{mastery}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{ width: `${mastery}%`, backgroundColor: color }}
            />
          </div>
        </div>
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
    </Card>
  )
}
