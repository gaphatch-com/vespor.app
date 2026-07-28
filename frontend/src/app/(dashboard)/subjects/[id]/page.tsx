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
  GraduationCap,
  Sigma,
  Link2,
} from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Gauge } from "@/components/control/gauge"
import { type LampTone } from "@/components/control/status-lamp"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ModulesSection } from "@/components/subjects/modules-section"
import { CheatSheetSection } from "@/components/subjects/cheat-sheet-section"
import { ResourceLinksSection } from "@/components/subjects/resource-links-section"
import { MarksSection } from "@/components/subjects/marks-section"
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
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    )
  }

  if (!subject) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 py-16 text-center">
        <p className="text-sm text-muted-foreground">
          Subject not found, or you don&apos;t have access to it.
        </p>
        <Button asChild variant="secondary">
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
    mastery >= 70 ? "On track" : mastery >= 40 ? "Needs work" : "Behind"

  return (
    <div className="cr-boot mx-auto flex max-w-3xl flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/subjects">
          <ArrowLeft className="h-4 w-4" /> Subjects
        </Link>
      </Button>

      <Panel bodyClassName="p-5 sm:p-6">
        <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
          <div className="flex items-center gap-3">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-lg font-semibold text-white"
              style={{ background: subject.color || "hsl(var(--primary))" }}
            >
              {subject.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-display text-2xl font-semibold tracking-tight text-foreground">
                {subject.name}
              </h1>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {subject.code || "No code"}
              </p>
            </div>
          </div>
          <div className="mx-auto sm:mx-0">
            <Gauge
              value={mastery}
              size={104}
              caption="Mastery"
              statusLabel={masteryStatus}
              tone={masteryTone}
            />
          </div>
        </div>
      </Panel>

      <Panel
        title="Notes"
        headerRight={
          <span className="flex items-center gap-3">
            <span className="readout text-xs text-muted-foreground">
              {subjectNotes.length}
            </span>
            <Link
              href="/notes"
              className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Open
            </Link>
          </span>
        }
        bodyClassName="p-2 pt-3"
      >
        {subjectNotes.length ? (
          <ul>
            {subjectNotes.slice(0, 5).map((n) => (
              <li key={n.id}>
                <Link
                  href={`/notes/${n.id}`}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate">{n.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            No notes yet.
          </p>
        )}
      </Panel>

      <Panel
        title="Open tasks"
        headerRight={
          <span className="flex items-center gap-3">
            <span className="readout text-xs text-muted-foreground">
              {subjectTasks.length}
            </span>
            <Link
              href="/tasks"
              className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Open
            </Link>
          </span>
        }
        bodyClassName="p-2 pt-3"
      >
        {subjectTasks.length ? (
          <ul>
            {subjectTasks.slice(0, 5).map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground"
              >
                <ListTodo className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{t.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            No open tasks.
          </p>
        )}
      </Panel>

      <Panel
        title="Marks"
        headerRight={
          <GraduationCap className="h-4 w-4 text-muted-foreground" />
        }
      >
        <MarksSection subjectId={id} />
      </Panel>

      <Panel
        title="Modules"
        headerRight={<ListChecks className="h-4 w-4 text-muted-foreground" />}
      >
        <ModulesSection subjectId={id} />
      </Panel>

      <Panel
        title="Cheat sheet"
        headerRight={<Sigma className="h-4 w-4 text-muted-foreground" />}
      >
        <CheatSheetSection subjectId={id} />
      </Panel>

      <Panel
        title="Resource links"
        headerRight={<Link2 className="h-4 w-4 text-muted-foreground" />}
      >
        <ResourceLinksSection subjectId={id} />
      </Panel>

      <Panel
        title="Files"
        headerRight={
          <span className="flex items-center gap-3">
            <span className="readout text-xs text-muted-foreground">
              {subjectFiles.length}
            </span>
            <Link
              href="/files"
              className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Open
            </Link>
          </span>
        }
        bodyClassName="p-2 pt-3"
      >
        {subjectFiles.length ? (
          <ul>
            {subjectFiles.slice(0, 5).map((f) => (
              <li
                key={f.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground"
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
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            No files yet.
          </p>
        )}
      </Panel>

      <Panel bodyClassName="flex items-center justify-between p-4">
        <span className="flex items-center gap-2 text-sm font-medium text-foreground">
          <CalendarCheck className="h-4 w-4 text-primary" /> Attendance &amp;
          bunk calculator
        </span>
        <Button asChild variant="secondary" size="sm">
          <Link href="/attendance">Open</Link>
        </Button>
      </Panel>
    </div>
  )
}
