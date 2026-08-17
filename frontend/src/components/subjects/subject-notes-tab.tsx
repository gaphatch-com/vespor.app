"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { FileText, Plus } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useCreateNote, useNotes } from "@/features/notes/hooks/use-notes"

export function SubjectNotesTab({ subjectId }: { subjectId: string }) {
  const router = useRouter()
  const { data: notes, isPending, isError, degraded, refetch } = useNotes()
  const create = useCreateNote()

  async function onCreate() {
    try {
      const note = await create.mutateAsync({ subjectId })
      router.push(`/notes/${note.id}`)
    } catch {
      toast.error("Couldn't create a note. Try again.")
    }
  }

  if (isPending) return <PageSkeleton rows={2} />
  if (isError || degraded) {
    return <ErrorCard onRetry={() => void refetch()} />
  }

  const list = (notes ?? []).filter((n) => n.subjectId === subjectId)

  if (list.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No notes for this subject"
        description="Notes you start here are filed under this subject automatically."
        action={{ label: "New note", onClick: () => void onCreate() }}
      />
    )
  }

  return (
    <Panel
      title="Notes"
      headerRight={
        <Button
          size="sm"
          onClick={() => void onCreate()}
          disabled={create.isPending}
        >
          <Plus className="h-4 w-4" />
          New note
        </Button>
      }
      bodyClassName="p-2 pt-3"
    >
      <ul>
        {list.map((n) => (
          <li key={n.id}>
            <Link
              href={`/notes/${n.id}`}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate">{n.title}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {new Date(n.updatedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
