"use client"

import { useRouter } from "next/navigation"
import { Share2 } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { useSharedNotes } from "@/hooks/use-shared-notes"

export default function SharedNotesPage() {
  const router = useRouter()
  const { data: notes, isLoading } = useSharedNotes()
  const all = notes ?? []

  return (
    <div className="cr-boot mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Shared with me"
        subtitle="Notes classmates have shared with you directly or through a study group."
      />

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : all.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {all.map((note) => (
            <button
              key={note.noteId}
              onClick={() => router.push(`/shared-notes/${note.noteId}`)}
              className="panel flex flex-col gap-2 rounded-xl p-4 text-left transition-all duration-150 hover:-translate-y-px hover:border-primary/30"
            >
              <h3 className="truncate font-display text-sm font-semibold text-foreground">
                {note.title}
              </h3>
              <p className="text-xs text-muted-foreground">
                {note.ownerName} · {note.sharedVia}
              </p>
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
              <span className="readout text-xs text-muted-foreground">
                Updated {new Date(note.updatedAt).toLocaleDateString()}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Share2}
          title="Nothing shared with you yet"
          description="When a classmate shares a note with you directly or through a study group, it'll show up here."
        />
      )}
    </div>
  )
}
