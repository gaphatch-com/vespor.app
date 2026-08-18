"use client"

import { Share2 } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { SharedNoteCard } from "@/features/notes/components/shared-note-card"
import { useSharedNotes } from "@/features/notes/hooks/use-shared-notes"

export default function SharedNotesPage() {
  const { data: notes, isPending, isError, degraded, refetch } = useSharedNotes()
  const all = notes ?? []

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Shared"
        title="Shared"
        accent="with you"
        subtitle="Notes classmates have shared with you directly or through a study group."
      />

      {isPending ? (
        <PageSkeleton rows={4} />
      ) : isError || degraded ? (
        // Without this branch a failed fetch rendered "Nothing shared with you
        // yet" — telling a student with twenty shared notes they had none.
        <ErrorCard onRetry={() => void refetch()} />
      ) : all.length === 0 ? (
        <EmptyState
          icon={Share2}
          title="Nothing shared with you yet"
          description="When a classmate shares a note with you directly or through a study group, it'll show up here."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {all.map((note) => (
            <SharedNoteCard key={note.noteId} note={note} />
          ))}
        </div>
      )}
    </div>
  )
}
