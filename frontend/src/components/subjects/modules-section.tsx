"use client"

import { useState } from "react"
import { ChevronDown, ListChecks, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { cn } from "@/lib/utils"
import {
  useModules,
  useCreateModule,
  useDeleteModule,
  useCreateLesson,
  useUpdateLesson,
  useDeleteLesson,
  type Module,
} from "@/features/subjects/hooks/use-modules"

function LessonRow({
  lesson,
  onToggle,
  onDelete,
}: {
  lesson: Module["lessons"][number]
  onToggle: (completed: boolean) => void
  onDelete: () => void
}) {
  return (
    <div className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors duration-150 hover:bg-muted/60">
      <Checkbox
        checked={lesson.completed}
        onCheckedChange={(checked) => onToggle(checked === true)}
        aria-label={lesson.completed ? "Mark incomplete" : "Mark complete"}
      />
      <span
        className={cn(
          "flex-1 truncate text-sm",
          lesson.completed
            ? "text-muted-foreground line-through"
            : "text-foreground"
        )}
      >
        {lesson.title}
      </span>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete lesson"
        className="shrink-0 rounded p-1 text-muted-foreground transition-opacity duration-150 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

function ModuleCard({
  subjectId,
  module: mod,
}: {
  subjectId: string
  module: Module
}) {
  const [open, setOpen] = useState(true)
  const [lessonTitle, setLessonTitle] = useState("")
  const createLesson = useCreateLesson(subjectId)
  const updateLesson = useUpdateLesson(subjectId)
  const deleteLesson = useDeleteLesson(subjectId)
  const deleteModule = useDeleteModule(subjectId)
  const confirm = useConfirm()

  const total = mod.progress?.total ?? mod.lessons.length
  const done =
    mod.progress?.done ?? mod.lessons.filter((l) => l.completed).length
  const percent = total > 0 ? Math.round((done / total) * 100) : 0

  async function addLesson() {
    const title = lessonTitle.trim()
    if (!title) return
    try {
      await createLesson.mutateAsync({ moduleId: mod.id, title })
      setLessonTitle("")
    } catch {
      toast.error("Couldn't add lesson. Try again.")
    }
  }

  async function removeModule() {
    const ok = await confirm({
      title: "Delete this module?",
      description: `"${mod.title}" and all its lessons will be removed.`,
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    try {
      await deleteModule.mutateAsync(mod.id)
      toast.success("Module deleted")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150",
              !open && "-rotate-90"
            )}
          />
          <span className="truncate font-display text-base font-semibold text-foreground">
            {mod.title}
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-3">
          <span className="readout whitespace-nowrap text-xs text-muted-foreground">
            {done}/{total}
          </span>
          <button
            type="button"
            onClick={removeModule}
            aria-label="Delete module"
            className="rounded p-1 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <Progress value={percent} className="mt-3 h-1.5" />

      {open ? (
        <div className="mt-3 flex flex-col gap-0.5 border-t border-border pt-2">
          {mod.lessons.map((lesson) => (
            <LessonRow
              key={lesson.id}
              lesson={lesson}
              onToggle={(completed) =>
                updateLesson.mutate({ id: lesson.id, completed })
              }
              onDelete={async () => {
                try {
                  await deleteLesson.mutateAsync(lesson.id)
                } catch {
                  toast.error("Couldn't delete lesson. Try again.")
                }
              }}
            />
          ))}

          <div className="mt-1 flex items-center gap-2 pl-1">
            <Input
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  addLesson()
                }
              }}
              placeholder="Add a lesson…"
              className="h-8 text-sm"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={createLesson.isPending || !lessonTitle.trim()}
              onClick={addLesson}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/**
 * Per-subject course outline — modules grouping lessons, each with a progress
 * bar and checkable lesson rows. Fetches its own data; embed with just a
 * `subjectId`.
 */
export function ModulesSection({ subjectId }: { subjectId: string }) {
  const { data: modules, isLoading, isError, degraded, refetch } =
    useModules(subjectId)
  const createModule = useCreateModule(subjectId)
  const [moduleTitle, setModuleTitle] = useState("")

  async function addModule() {
    const title = moduleTitle.trim()
    if (!title) return
    try {
      await createModule.mutateAsync(title)
      setModuleTitle("")
    } catch {
      toast.error("Couldn't add module. Try again.")
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
    )
  }

  const list = modules ?? []

  // Modules carry lesson checkboxes — showing none when the fetch failed hides
  // completed work and invites the student to rebuild the syllabus by hand.
  if (isError || degraded) {
    return (
      <ErrorCard
        onRetry={() => void refetch()}
        title="Couldn't load modules"
        body="Your progress is safe — this is a problem on our side."
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <ListChecks className="h-6 w-6 text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No modules yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Break this subject into modules and lessons to track your progress
            through it.
          </p>
        </div>
      ) : (
        list.map((mod) => (
          <ModuleCard key={mod.id} subjectId={subjectId} module={mod} />
        ))
      )}

      <div className="flex items-center gap-2">
        <Input
          value={moduleTitle}
          onChange={(e) => setModuleTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              addModule()
            }
          }}
          placeholder="Add a module…"
          className="h-9 text-sm"
        />
        <Button
          type="button"
          variant="secondary"
          disabled={createModule.isPending || !moduleTitle.trim()}
          onClick={addModule}
        >
          <Plus className="h-4 w-4" />
          Add module
        </Button>
      </div>
    </div>
  )
}
