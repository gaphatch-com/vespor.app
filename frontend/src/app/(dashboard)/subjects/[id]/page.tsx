"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowLeft,
  FileText,
  ListTodo,
  File as FileIcon,
  CalendarCheck,
  ListChecks,
  Sigma,
} from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Gauge } from "@/components/control/gauge"
import { type LampTone } from "@/components/control/status-lamp"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ModulesSection } from "@/components/subjects/modules-section"
import { CheatSheetSection } from "@/components/subjects/cheat-sheet-section"
import { type Subject } from "@/hooks/use-subjects"
import { useNotes } from "@/hooks/use-notes"
import { useTasks } from "@/hooks/use-tasks"
import { useFiles, formatBytes } from "@/hooks/use-files"

export default function SubjectDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const { id } = params

  const { data: subject, isLoading } = useQuery<Subject | null>({
    queryKey: ["subject", id],
    queryFn: async () => {
      const res = await fetch(`/api/subjects/${id}`)
      if (!res.ok) return null
      return res.json()
    },
  })
  const { data: notes = [] } = useNotes()
  const { data: tasks = [] } = useTasks()
  const { data: filesData } = useFiles()

  const subjectNotes = notes.filter((n) => n.subjectId === id)
  const subjectTasks = tasks.filter((t) => t.subjectId === id && !t.completed)
  const subjectFiles = (filesData?.files ?? []).filter(
    (f) => f.subjectId === id
  )

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-md" />
      </div>
    )
  }

  if (!subject) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 py-16 text-center">
        <p className="label-mono">SUBJECT // NOT FOUND</p>
        <p className="text-sm text-muted-foreground">
          Subject not found, or you don&apos;t have access to it.
        </p>
        <Button asChild variant="secondary" className="pressable">
          <Link href="/subjects">
            <ArrowLeft className="h-4 w-4" /> Back to subjects
          </Link>
        </Button>
      </div>
    )
  }

  const mastery = Math.round(subject.masteryScore)
  const masteryTone: LampTone =
    mastery >= 70 ? "safe" : mastery >= 40 ? "warn" : "danger"
  const masteryStatus =
    mastery >= 70 ? "ON TRACK" : mastery >= 40 ? "NEEDS WORK" : "BEHIND"

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="pressable self-start"
      >
        <Link href="/subjects">
          <ArrowLeft className="h-4 w-4" /> Subjects
        </Link>
      </Button>

      {/* Console header — the subject's instrument face */}
      <Panel className="cr-boot" bodyClassName="p-5 sm:p-6">
        <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
          <div className="flex items-center gap-3">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-lg font-extrabold text-white"
              style={{
                background: subject.color || "#C96442",
                boxShadow: `0 0 16px ${subject.color || "#C96442"}66`,
              }}
            >
              {subject.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="label-mono text-primary">SUBJECT // CONSOLE</p>
              <h1 className="mt-0.5 truncate font-display text-2xl font-bold tracking-tight text-foreground">
                {subject.name}
              </h1>
              <p className="readout mt-0.5 text-xs text-muted-foreground">
                {subject.code || "NO CODE"}
              </p>
            </div>
          </div>
          <div className="mx-auto sm:mx-0">
            <Gauge
              value={mastery}
              size={104}
              caption="MASTERY"
              statusLabel={masteryStatus}
              tone={masteryTone}
            />
          </div>
        </div>
      </Panel>

      {/* Notes */}
      <Panel
        title="NOTES"
        headerRight={
          <span className="flex items-center gap-3">
            <span className="readout text-xs text-muted-foreground">
              {String(subjectNotes.length).padStart(2, "0")}
            </span>
            <Link href="/notes" className="label-mono hover:text-primary">
              OPEN →
            </Link>
          </span>
        }
        bodyClassName="p-0"
      >
        {subjectNotes.length ? (
          <ul className="divide-y divide-border">
            {subjectNotes.slice(0, 5).map((n, i) => (
              <li key={n.id}>
                <Link
                  href={`/notes/${n.id}`}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-muted/40"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="readout text-xs text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{n.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No notes yet.
          </p>
        )}
      </Panel>

      {/* Tasks */}
      <Panel
        title="OPEN TASKS"
        headerRight={
          <span className="flex items-center gap-3">
            <span className="readout text-xs text-muted-foreground">
              {String(subjectTasks.length).padStart(2, "0")}
            </span>
            <Link href="/tasks" className="label-mono hover:text-primary">
              OPEN →
            </Link>
          </span>
        }
        bodyClassName="p-0"
      >
        {subjectTasks.length ? (
          <ul className="divide-y divide-border">
            {subjectTasks.slice(0, 5).map((t, i) => (
              <li
                key={t.id}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground"
              >
                <ListTodo className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span className="readout text-xs text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1 truncate">{t.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No open tasks.
          </p>
        )}
      </Panel>

      {/* Modules */}
      <Panel
        title="MODULES"
        headerRight={<ListChecks className="h-4 w-4 text-primary" />}
      >
        <ModulesSection subjectId={id} />
      </Panel>

      {/* Cheat sheet */}
      <Panel
        title="CHEAT SHEET"
        headerRight={<Sigma className="h-4 w-4 text-secondary" />}
      >
        <CheatSheetSection subjectId={id} />
      </Panel>

      {/* Files */}
      <Panel
        title="FILES"
        headerRight={
          <span className="flex items-center gap-3">
            <span className="readout text-xs text-muted-foreground">
              {String(subjectFiles.length).padStart(2, "0")}
            </span>
            <Link href="/files" className="label-mono hover:text-primary">
              OPEN →
            </Link>
          </span>
        }
        bodyClassName="p-0"
      >
        {subjectFiles.length ? (
          <ul className="divide-y divide-border">
            {subjectFiles.slice(0, 5).map((f) => (
              <li
                key={f.id}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground"
              >
                <FileIcon className="h-3.5 w-3.5 shrink-0 text-tertiary" />
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                <span className="readout shrink-0 text-xs text-muted-foreground">
                  {formatBytes(f.size)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No files yet.
          </p>
        )}
      </Panel>

      {/* Attendance link */}
      <Panel bodyClassName="flex items-center justify-between p-4">
        <span className="flex items-center gap-2 text-sm font-medium text-foreground">
          <CalendarCheck className="h-4 w-4 text-primary" /> Attendance &amp;
          bunk calculator
        </span>
        <Button asChild variant="secondary" size="sm" className="pressable">
          <Link href="/attendance">Open</Link>
        </Button>
      </Panel>
    </div>
  )
}
