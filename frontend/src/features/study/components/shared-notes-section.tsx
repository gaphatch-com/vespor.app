"use client"

import Link from "next/link"
import { Share2 } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useSharedNotes } from "@/features/notes/hooks/use-shared-notes"

export function SharedNotesSection() {
  const { data, isPending, isError, degraded, refetch } = useSharedNotes()

  const notes = data ?? []
  const recent = [...notes]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3)

  return (
    <HubSection
      title="Shared with me"
      href="/shared-notes"
      linkLabel="All shared notes"
      headerRight={
        notes.length > 0 ? (
          <span className="readout text-xs text-muted-foreground">
            {notes.length}
          </span>
        ) : undefined
      }
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={Share2}
          title="Nothing shared yet"
          description="Notes classmates share with you — directly or through a study group — land here."
        />
      ) : (
        <ul className="flex flex-col gap-1">
          {recent.map((n) => (
            <li key={n.noteId}>
              <Link
                href={`/shared-notes/${n.noteId}`}
                className="flex items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-150 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {n.title}
                </span>
                <span className="readout shrink-0 text-xs text-muted-foreground">
                  {n.ownerName}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </HubSection>
  )
}
