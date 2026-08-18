"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { FileText, Layers } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useDecks } from "@/hooks/use-ai"
import { useNotes } from "@/features/notes/hooks/use-notes"

export function ContinueSection() {
  const router = useRouter()
  // Contracts §8 names the deck hook "useAiDecks"; use-ai.ts (Plan-01-owned)
  // exports useDecks — same hook, same shape.
  const notes = useNotes()
  const decks = useDecks()

  const isPending = notes.isPending || decks.isPending
  const isError = notes.isError || decks.isError
  const degraded = notes.degraded || decks.degraded

  const recentNotes = [...(notes.data ?? [])]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3)
  const recentDecks = [...(decks.data ?? [])]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3)

  return (
    <HubSection
      title="Continue"
      href="/notes"
      linkLabel="All notes"
      className="md:col-span-2"
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard
          onRetry={() => {
            void notes.refetch()
            void decks.refetch()
          }}
        />
      ) : recentNotes.length === 0 && recentDecks.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nothing in progress"
          description="Notes you write and decks you generate pick up here."
          action={{
            label: "Write a note",
            onClick: () => router.push("/notes"),
          }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <ul className="flex flex-col gap-1">
            {recentNotes.map((n) => (
              <li key={n.id}>
                <Link
                  href={`/notes/${n.id}`}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <FileText
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {n.title}
                    </span>
                    <span className="readout block text-xs text-muted-foreground">
                      {new Date(n.updatedAt).toLocaleDateString()}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="flex flex-col gap-1">
            {recentDecks.map((d) => (
              <li key={d.id}>
                <Link
                  href="/review"
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <Layers
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {d.title}
                    </span>
                    <span className="readout block text-xs text-muted-foreground">
                      {d.cardCount} cards
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </HubSection>
  )
}
