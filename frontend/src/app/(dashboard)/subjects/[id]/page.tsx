"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { ErrorCard, PageSkeleton } from "@/components/shared/async-states"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SubjectOverviewTab } from "@/features/subjects/components/subject-overview-tab"
import { SubjectAttendancePanel } from "@/features/attendance/components/subject-attendance-panel"
import { SubjectMarksTab } from "@/features/subjects/components/subject-marks-tab"
import { SubjectNotesTab } from "@/features/subjects/components/subject-notes-tab"
import { SubjectFilesTab } from "@/features/subjects/components/subject-files-tab"
import { ModulesSection } from "@/features/subjects/components/modules-section"
import { CheatSheetSection } from "@/features/subjects/components/cheat-sheet-section"
import { ResourceLinksSection } from "@/features/subjects/components/resource-links-section"
import { useSubjects } from "@/features/subjects/hooks/use-subjects"
import { subjectColorKey } from "@/lib/subject-colors"

const TAB_VALUES = [
  "overview",
  "attendance",
  "marks",
  "notes",
  "files",
  "modules",
] as const
type TabValue = (typeof TAB_VALUES)[number]

const TAB_LABEL: Record<TabValue, string> = {
  overview: "Overview",
  attendance: "Attendance",
  marks: "Marks",
  notes: "Notes",
  files: "Files",
  modules: "Modules",
}

export default function SubjectDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const { id } = params
  const router = useRouter()
  const searchParams = useSearchParams()
  const {
    data: subjects,
    isPending,
    isError,
    degraded,
    refetch,
  } = useSubjects()

  // The tab lives in the URL so /attendance risk rows, the Life hub, and ⌘K
  // can land on exactly the right pane — and back/refresh keep it.
  const tabParam = searchParams.get("tab")
  const tab: TabValue = (TAB_VALUES as readonly string[]).includes(
    tabParam ?? ""
  )
    ? (tabParam as TabValue)
    : "overview"

  function onTabChange(next: string) {
    router.replace(
      next === "overview" ? `/subjects/${id}` : `/subjects/${id}?tab=${next}`,
      { scroll: false }
    )
  }

  if (isPending) {
    return <PageSkeleton className="mx-auto max-w-4xl" />
  }

  if (isError || degraded) {
    return (
      <div className="mx-auto max-w-4xl">
        <ErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  // The list only ever contains the signed-in user's subjects, so a missing
  // id covers both "doesn't exist" and "not yours" — same as the old 404.
  const subject = subjects?.find((s) => s.id === id)
  if (!subject) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 py-16 text-center">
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

  const colorKey = subjectColorKey(subject.color)

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/subjects">
          <ArrowLeft className="h-4 w-4" /> Subjects
        </Link>
      </Button>

      {/* Identity header — tinted chip, never white-on-color (DEC-027). */}
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-lg font-semibold"
          style={{
            backgroundColor: `hsl(var(--${colorKey}) / 0.15)`,
            color: `hsl(var(--${colorKey}))`,
          }}
        >
          {subject.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="truncate font-display text-3xl font-semibold tracking-tight text-foreground">
            {subject.name}
          </h1>
          <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            {subject.code || "No code"}
            {subject.creditHours != null
              ? ` · ${subject.creditHours} credits`
              : ""}
          </p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={onTabChange}>
        <div className="overflow-x-auto">
          <TabsList className="w-max">
            {TAB_VALUES.map((v) => (
              <TabsTrigger key={v} value={v}>
                {TAB_LABEL[v]}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="overview" className="mt-4">
          <SubjectOverviewTab subject={subject} />
        </TabsContent>

        <TabsContent value="attendance" className="mt-4">
          <SubjectAttendancePanel
            subjectId={subject.id}
            subjectName={subject.name}
          />
        </TabsContent>

        <TabsContent value="marks" className="mt-4">
          <SubjectMarksTab subjectId={subject.id} />
        </TabsContent>

        <TabsContent value="notes" className="mt-4">
          <SubjectNotesTab subjectId={subject.id} />
        </TabsContent>

        <TabsContent value="files" className="mt-4">
          <SubjectFilesTab subjectId={subject.id} />
        </TabsContent>

        {/* Modules keeps its whole course-content family together: modules,
            cheat sheet, resource links — all existing CRUD, untouched. */}
        <TabsContent value="modules" className="mt-4">
          <div className="flex flex-col gap-4">
            <Panel title="Modules">
              <ModulesSection subjectId={subject.id} />
            </Panel>
            <Panel title="Cheat sheet">
              <CheatSheetSection subjectId={subject.id} />
            </Panel>
            <Panel title="Resource links">
              <ResourceLinksSection subjectId={subject.id} />
            </Panel>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
