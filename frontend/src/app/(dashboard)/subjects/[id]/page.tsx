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
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { NotchCard } from "@/components/ui/notch-card"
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
        <Skeleton className="h-32 w-full rounded-lg" />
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

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/subjects">
          <ArrowLeft className="h-4 w-4" /> Subjects
        </Link>
      </Button>

      {/* Header */}
      <div className="flex items-center gap-3">
        <span
          className="flex h-12 w-12 items-center justify-center rounded-xl text-lg font-extrabold text-white"
          style={{ background: subject.color || "#C96442" }}
        >
          {subject.name.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-secondary/80">
            Subject
          </span>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
            {subject.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {subject.code || "No code"} · Mastery{" "}
            {Math.round(subject.masteryScore)}%
          </p>
        </div>
      </div>

      {/* Notes */}
      <NotchCard className="warm-shadow">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4 text-primary" /> Notes (
            {subjectNotes.length})
          </CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/notes">Open</Link>
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          {subjectNotes.length ? (
            subjectNotes.slice(0, 5).map((n) => (
              <Link
                key={n.id}
                href={`/notes/${n.id}`}
                className="truncate rounded px-2 py-1.5 text-sm text-foreground hover:bg-muted"
              >
                {n.title}
              </Link>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No notes yet.</p>
          )}
        </CardContent>
      </NotchCard>

      {/* Tasks */}
      <NotchCard className="warm-shadow">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <ListTodo className="h-4 w-4 text-secondary" /> Open tasks (
            {subjectTasks.length})
          </CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/tasks">Open</Link>
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          {subjectTasks.length ? (
            subjectTasks.slice(0, 5).map((t) => (
              <div key={t.id} className="px-2 py-1.5 text-sm text-foreground">
                {t.title}
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No open tasks.</p>
          )}
        </CardContent>
      </NotchCard>

      {/* Modules */}
      <NotchCard className="warm-shadow">
        <CardHeader className="space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <ListChecks className="h-4 w-4 text-primary" /> Modules
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ModulesSection subjectId={id} />
        </CardContent>
      </NotchCard>

      {/* Cheat sheet */}
      <NotchCard className="warm-shadow">
        <CardHeader className="space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sigma className="h-4 w-4 text-secondary" /> Cheat sheet
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CheatSheetSection subjectId={id} />
        </CardContent>
      </NotchCard>

      {/* Files */}
      <NotchCard className="warm-shadow">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileIcon className="h-4 w-4 text-tertiary" /> Files (
            {subjectFiles.length})
          </CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/files">Open</Link>
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          {subjectFiles.length ? (
            subjectFiles.slice(0, 5).map((f) => (
              <div
                key={f.id}
                className="flex justify-between px-2 py-1.5 text-sm text-foreground"
              >
                <span className="truncate">{f.name}</span>
                <span className="shrink-0 text-muted-foreground">
                  {formatBytes(f.size)}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No files yet.</p>
          )}
        </CardContent>
      </NotchCard>

      {/* Attendance link */}
      <NotchCard className="warm-shadow">
        <CardContent className="flex items-center justify-between py-4">
          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
            <CalendarCheck className="h-4 w-4 text-primary" /> Attendance & bunk
            calculator
          </span>
          <Button asChild variant="secondary" size="sm">
            <Link href="/attendance">Open</Link>
          </Button>
        </CardContent>
      </NotchCard>
    </div>
  )
}
