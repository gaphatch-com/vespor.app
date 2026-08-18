"use client"

import { useRouter } from "next/navigation"
import { BookMarked } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useLibraryItems } from "@/features/library/hooks/use-library-items"
import { dueBadge } from "@/features/library/library-items"

export function LibrarySection() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useLibraryItems()

  const borrowed = (data ?? []).filter((i) => i.status === "BORROWED")
  // Soonest due first, undated last — the same order the page itself uses.
  const soonest = [...borrowed]
    .sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    })
    .slice(0, 3)

  return (
    <HubSection
      title="Library"
      href="/library"
      linkLabel="All books"
      headerRight={
        borrowed.length > 0 ? (
          <span className="readout text-xs text-muted-foreground">
            {borrowed.length} out
          </span>
        ) : undefined
      }
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : borrowed.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="Nothing checked out"
          description="Track library books and their due dates before a fine finds you."
          action={{ label: "Add a book", onClick: () => router.push("/library") }}
        />
      ) : (
        <ul className="flex flex-col gap-1">
          {soonest.map((item) => {
            const badge = dueBadge(item.status, item.dueDate)
            return (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2"
              >
                <BookMarked
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {item.title}
                </span>
                <span
                  className={`readout shrink-0 text-xs ${
                    badge === "overdue"
                      ? "text-critical"
                      : badge === "due-soon"
                        ? "text-caution"
                        : "text-muted-foreground"
                  }`}
                >
                  {item.dueDate
                    ? badge === "overdue"
                      ? "Overdue"
                      : `Due ${new Date(item.dueDate).toLocaleDateString()}`
                    : "No due date"}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </HubSection>
  )
}
