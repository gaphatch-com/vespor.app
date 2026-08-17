"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { NotchCard } from "@/components/ui/notch-card"
import { DegradedNote } from "@/components/shared/async-states"
import { useCreateSubject, useSubjects } from "@/features/subjects/hooks/use-subjects"
import { useCreateTask } from "@/features/tasks/hooks/use-tasks"
import { useCreateNote, useUpdateNote } from "@/features/notes/hooks/use-notes"

// Mirrors the `ProposedAction` shape returned by POST /api/ai/chat/action.
// Kept as a local type (rather than importing from the route) so this
// component has no dependency on server-only code.
export type ProposedAction =
  | {
      type: "create_subject"
      args: {
        name: string
        code?: string
        color?: string
        creditHours?: number
      }
      summary: string
    }
  | {
      type: "create_task"
      args: {
        title: string
        dueAt?: string
        priority?: "LOW" | "MEDIUM" | "HIGH"
        subjectName?: string
      }
      summary: string
    }
  | {
      type: "create_note"
      args: {
        title: string
        content?: string
        subjectName?: string
      }
      summary: string
    }

const TITLES: Record<ProposedAction["type"], string> = {
  create_subject: "Create subject",
  create_task: "Create task",
  create_note: "Create note",
}

function resolveSubjectId(
  subjects: { id: string; name: string }[] | undefined,
  name: string | undefined
): string | undefined {
  if (!name || !subjects?.length) return undefined
  const norm = name.trim().toLowerCase()
  const exact = subjects.find((s) => s.name.trim().toLowerCase() === norm)
  if (exact) return exact.id
  const partial = subjects.find((s) => {
    const sn = s.name.trim().toLowerCase()
    return sn.includes(norm) || norm.includes(sn)
  })
  return partial?.id
}

function formatDue(dueAt: string): string {
  const d = new Date(dueAt)
  if (Number.isNaN(d.getTime())) return dueAt
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function truncate(s: string, n: number): string {
  const trimmed = s.trim()
  return trimmed.length > n ? trimmed.slice(0, n).trim() + "…" : trimmed
}

type Field = { label: string; value: string }

function buildFields(
  action: ProposedAction,
  resolvedName: string | undefined
): Field[] {
  if (action.type === "create_subject") {
    const fields: Field[] = [{ label: "Name", value: action.args.name }]
    if (action.args.code) fields.push({ label: "Code", value: action.args.code })
    if (action.args.creditHours != null) {
      fields.push({
        label: "Credit hours",
        value: String(action.args.creditHours),
      })
    }
    return fields
  }

  const subjectValue = resolvedName
    ? resolvedName
    : action.args.subjectName
      ? `"${action.args.subjectName}" (not found — will be unlinked)`
      : "None"

  if (action.type === "create_task") {
    const fields: Field[] = [{ label: "Title", value: action.args.title }]
    if (action.args.priority) {
      fields.push({ label: "Priority", value: action.args.priority })
    }
    if (action.args.dueAt) {
      fields.push({ label: "Due", value: formatDue(action.args.dueAt) })
    }
    fields.push({ label: "Subject", value: subjectValue })
    return fields
  }

  // create_note
  const fields: Field[] = [{ label: "Title", value: action.args.title }]
  fields.push({ label: "Subject", value: subjectValue })
  if (action.args.content) {
    fields.push({ label: "Content", value: truncate(action.args.content, 140) })
  }
  return fields
}

/**
 * Confirm-before-create card for AI chat "Ask Vespor" actions. Given a
 * proposed action (from POST /api/ai/chat/action), renders the parsed
 * fields plus Confirm/Dismiss. Confirm calls the existing userId-scoped
 * CRUD hooks (useCreateSubject/useCreateTask/useCreateNote) — never a raw
 * write from this component — so query-cache invalidation matches the same
 * keys those hooks already use elsewhere in the app.
 */
export function ActionConfirm({
  action,
  onDone,
}: {
  action: ProposedAction | null
  onDone?: () => void
}) {
  const [pending, setPending] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const {
    data: subjects,
    isError: subjectsError,
    degraded: subjectsDegraded,
    refetch: refetchSubjects,
  } = useSubjects()
  const createSubject = useCreateSubject()
  const createTask = useCreateTask()
  const createNote = useCreateNote()
  const updateNote = useUpdateNote()

  if (!action || dismissed) return null

  const subjectName =
    action.type === "create_task" || action.type === "create_note"
      ? action.args.subjectName
      : undefined
  const resolvedSubjectId = resolveSubjectId(subjects, subjectName)
  const resolvedName = resolvedSubjectId
    ? subjects?.find((s) => s.id === resolvedSubjectId)?.name
    : undefined

  // resolveSubjectId returns undefined both when the subject genuinely does not
  // exist and when the subject list failed to load — and the confirm handler
  // turns undefined into `subjectId: null`. Confirming through a failed fetch
  // would file the task nowhere while the card said it was going to "Physics".
  const subjectLookupFailed =
    Boolean(subjectName) && (subjectsError || subjectsDegraded)

  function handleDismiss() {
    setDismissed(true)
    onDone?.()
  }

  async function handleConfirm() {
    if (!action) return
    setPending(true)
    try {
      if (action.type === "create_subject") {
        await createSubject.mutateAsync({
          name: action.args.name,
          code: action.args.code || null,
          color: action.args.color || null,
          creditHours: action.args.creditHours ?? null,
        })
        toast.success(`Subject "${action.args.name}" created`)
      } else if (action.type === "create_task") {
        await createTask.mutateAsync({
          title: action.args.title,
          dueAt: action.args.dueAt || null,
          priority: action.args.priority,
          subjectId: resolvedSubjectId || null,
        })
        toast.success(`Task "${action.args.title}" created`)
      } else {
        const note = await createNote.mutateAsync({
          title: action.args.title,
          subjectId: resolvedSubjectId || null,
        })
        const content = action.args.content?.trim()
        if (content) {
          // Best-effort: POST /api/notes only creates a blank note, so a
          // short follow-up PUT seeds the initial TipTap doc from the
          // model's suggested content. If this fails, the note itself
          // still exists — just empty — so we don't fail the whole action.
          await updateNote
            .mutateAsync({
              id: note.id,
              content: {
                type: "doc",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: content }],
                  },
                ],
              },
            })
            .catch(() => {})
        }
        toast.success(`Note "${action.args.title}" created`)
      }
      setDismissed(true)
      onDone?.()
    } catch {
      toast.error("Couldn't create that. Please try again.")
    } finally {
      setPending(false)
    }
  }

  const fields = buildFields(action, resolvedName)

  return (
    <NotchCard size="sm" className="w-full max-w-md p-4">
      <div className="flex flex-col gap-3">
        <div>
          <p className="font-display text-sm font-semibold text-primary">
            {TITLES[action.type]}
          </p>
          <p className="mt-0.5 text-sm text-foreground">{action.summary}</p>
        </div>
        <dl className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-3 text-sm">
          {fields.map((f) => (
            <div key={f.label} className="flex justify-between gap-3">
              <dt className="shrink-0 text-muted-foreground">{f.label}</dt>
              <dd className="text-right font-medium text-foreground">
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
        {subjectLookupFailed ? (
          <DegradedNote onRetry={() => void refetchSubjects()}>
            Couldn&apos;t check your subjects, so this can&apos;t be filed under
            &ldquo;{subjectName}&rdquo; yet.
          </DegradedNote>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            disabled={pending}
          >
            Dismiss
          </Button>
          <Button
            size="sm"
            onClick={handleConfirm}
            disabled={pending || subjectLookupFailed}
          >
            {pending ? "Creating…" : "Confirm"}
          </Button>
        </div>
      </div>
    </NotchCard>
  )
}
