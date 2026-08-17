"use client"

import { useState } from "react"
import { Briefcase } from "lucide-react"
import type {
  ApplicationStage,
  InternshipApplication,
} from "@/features/placements/hooks/use-internship-applications"

const COLUMNS: { key: ApplicationStage; label: string; dot: string }[] = [
  { key: "WISHLIST", label: "Wishlist", dot: "bg-muted-foreground" },
  { key: "APPLIED", label: "Applied", dot: "bg-primary" },
  { key: "OA", label: "OA", dot: "bg-warning" },
  { key: "INTERVIEW", label: "Interview", dot: "bg-warning" },
  { key: "OFFER", label: "Offer", dot: "bg-tertiary" },
  { key: "REJECTED", label: "Rejected", dot: "bg-destructive" },
]

function deadlineLabel(iso: string | null) {
  if (!iso) return null
  const d = new Date(iso)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const due = new Date(d)
  due.setHours(0, 0, 0, 0)
  const overdue = due < today
  const isToday = due.getTime() === today.getTime()
  const label = isToday
    ? "Today"
    : d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
  return { label, overdue }
}

/**
 * Drag-and-drop application board, one column per pipeline stage. Mirrors
 * the mechanics of components/tasks/task-board.tsx (same drag/drop pattern,
 * different columns) rather than pulling in a DnD library for one board.
 */
export function ApplicationBoard({
  applications,
  onEdit,
  onMove,
}: {
  applications: InternshipApplication[]
  onEdit: (app: InternshipApplication) => void
  onMove: (app: InternshipApplication, stage: ApplicationStage) => void
}) {
  const [dragId, setDragId] = useState<string | null>(null)
  const [overCol, setOverCol] = useState<ApplicationStage | null>(null)
  // WITHDRAWN has no column — it's an end state reachable from the edit
  // dialog, not a place applications sit and get worked from day to day.
  const visible = applications.filter((a) => a.stage !== "WITHDRAWN")

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {COLUMNS.map((col) => {
        const items = visible
          .filter((a) => a.stage === col.key)
          .sort((a, b) => a.order - b.order)
        const isOver = overCol === col.key
        return (
          <div
            key={col.key}
            onDragOver={(e) => {
              e.preventDefault()
              setOverCol(col.key)
            }}
            onDragLeave={() => setOverCol((c) => (c === col.key ? null : c))}
            onDrop={() => {
              const app = visible.find((a) => a.id === dragId)
              if (app && app.stage !== col.key) onMove(app, col.key)
              setDragId(null)
              setOverCol(null)
            }}
            className="panel tick-corners relative flex min-h-40 flex-col gap-2 overflow-hidden rounded-md p-3 transition-colors"
            style={
              isOver
                ? {
                    borderColor: "hsl(var(--primary) / 0.6)",
                    boxShadow: "0 0 0 1.5px hsl(var(--primary) / 0.5)",
                  }
                : undefined
            }
          >
            <div className="flex items-center gap-2 border-b border-border px-1 pb-2">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${col.dot}`} />
              <span className="label-mono flex-1">{col.label}</span>
              <span className="readout text-xs text-muted-foreground">
                {items.length}
              </span>
            </div>

            {items.map((app) => {
              const deadline = deadlineLabel(app.deadline)
              return (
                <div
                  key={app.id}
                  draggable
                  onDragStart={() => setDragId(app.id)}
                  onDragEnd={() => setDragId(null)}
                  onClick={() => onEdit(app)}
                  className={`pressable group cursor-grab rounded-md border border-border bg-card p-3 transition-colors hover:border-primary/40 active:cursor-grabbing ${
                    dragId === app.id ? "opacity-50" : ""
                  }`}
                >
                  <p className="text-sm font-medium text-foreground">
                    {app.company}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {app.role}
                  </p>
                  {deadline ? (
                    <p
                      className={`readout mt-2 text-xs ${
                        deadline.overdue
                          ? "font-semibold text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      Due {deadline.label}
                    </p>
                  ) : null}
                </div>
              )
            })}

            {items.length === 0 ? (
              <p className="flex flex-1 items-center justify-center gap-1.5 px-1 py-4 text-center text-xs text-muted-foreground">
                <Briefcase className="h-3 w-3" />
                Drop here
              </p>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
