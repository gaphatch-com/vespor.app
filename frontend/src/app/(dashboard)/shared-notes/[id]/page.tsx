"use client"

import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ErrorCard, PageSkeleton } from "@/components/shared/async-states"
import { StatusLamp } from "@/components/control/status-lamp"
import { NoteEditor } from "@/features/notes/components/note-editor"
import { useSharedNote } from "@/features/notes/hooks/use-shared-notes"

export default function SharedNoteViewerPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const router = useRouter()
  const { data: note, isPending, isError, degraded, refetch } = useSharedNote(id)

  if (isPending) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <PageSkeleton rows={3} />
      </div>
    )
  }

  // `degraded` means we could not ask (401/503). A plain null with no flag is
  // the API's real answer: this note is not shared with you.
  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => router.push("/shared-notes")}
        >
          <ArrowLeft className="h-4 w-4" /> Shared notes
        </Button>
        <ErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  if (!note) {
    return (
      <div className="mx-auto max-w-3xl">
        <Button variant="ghost" onClick={() => router.push("/shared-notes")}>
          <ArrowLeft className="h-4 w-4" /> Back to shared notes
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">
          This note isn&apos;t shared with you (anymore), or it doesn&apos;t
          exist.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/shared-notes")}
        >
          <ArrowLeft className="h-4 w-4" /> Shared notes
        </Button>
        <StatusLamp tone="idle" label="View only" />
      </div>

      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          {note.title}
        </h1>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Eye className="h-3.5 w-3.5" />
          Shared by {note.ownerName} · Updated{" "}
          {new Date(note.updatedAt).toLocaleDateString()}
        </p>
      </div>

      {note.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {note.tags.map((t) => (
            <span
              key={t}
              className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            >
              #{t}
            </span>
          ))}
        </div>
      ) : null}

      <NoteEditor content={note.content} editable={false} />
    </div>
  )
}
