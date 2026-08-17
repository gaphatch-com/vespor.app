"use client"

import { useState } from "react"
import { BookMarked, Plus } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { LibraryStats } from "@/features/library/components/library-stats"
import { LibraryItemRow } from "@/features/library/components/library-item-row"
import { LibraryItemDialog } from "@/features/library/components/library-item-dialog"
import { useLibraryItems, type LibraryItem } from "@/features/library/hooks/use-library-items"

export default function LibraryPage() {
  const {
    data: items,
    isPending,
    isError,
    degraded,
    refetch,
  } = useLibraryItems()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<LibraryItem | null>(null)

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(item: LibraryItem) {
    setEditing(item)
    setDialogOpen(true)
  }

  const all = items ?? []
  const wishlist = all.filter((i) => i.status === "WISHLIST")
  const borrowed = all
    .filter((i) => i.status === "BORROWED")
    .sort((a, b) => {
      // Overdue first, then soonest due date, undated last.
      if (!a.dueDate && !b.dueDate) return 0
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    })
  const history = all.filter(
    (i) => i.status === "RETURNED" || i.status === "LOST"
  )

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Library"
        title="Books"
        accent="on loan"
        subtitle={
          items
            ? `${borrowed.length} borrowed, ${wishlist.length} on your want-to-borrow list.`
            : "Track library books, due dates, and renewals."
        }
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Add book
          </Button>
        }
      />

      {isPending ? (
        <PageSkeleton rows={3} />
      ) : isError || degraded ? (
        // A failed fetch used to render "Nothing checked out" — telling a
        // student with an overdue book that they owed nothing.
        <ErrorCard onRetry={() => void refetch()} />
      ) : (
        <>
          {all.length > 0 ? <LibraryStats borrowed={borrowed} /> : null}

          <Panel
            title="Borrowed"
            headerRight={
              <span className="readout text-xs text-muted-foreground">
                {borrowed.length}
              </span>
            }
            bodyClassName="flex flex-col gap-1 p-2 pt-3"
          >
            {borrowed.length > 0 ? (
              <ul>
                {borrowed.map((item) => (
                  <li key={item.id}>
                    <LibraryItemRow item={item} onEdit={openEdit} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={BookMarked}
                title="Nothing checked out"
                description="Books you're currently borrowing will show up here with their due dates."
                variant="row"
              />
            )}
          </Panel>

          <Panel
            title="Want to borrow"
            headerRight={
              <span className="readout text-xs text-muted-foreground">
                {wishlist.length}
              </span>
            }
            bodyClassName="flex flex-col gap-1 p-2 pt-3"
          >
            {wishlist.length > 0 ? (
              <ul>
                {wishlist.map((item) => (
                  <li key={item.id}>
                    <LibraryItemRow item={item} onEdit={openEdit} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={BookMarked}
                title="No books on your list"
                description="Add titles you're planning to pick up next."
                variant="row"
              />
            )}
          </Panel>

          {history.length > 0 ? (
            <Panel
              title="History"
              headerRight={
                <span className="readout text-xs text-muted-foreground">
                  {history.length}
                </span>
              }
              bodyClassName="flex flex-col gap-1 p-2 pt-3"
            >
              <ul>
                {history.map((item) => (
                  <li key={item.id}>
                    <LibraryItemRow item={item} onEdit={openEdit} />
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </>
      )}

      <LibraryItemDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
      />
    </div>
  )
}
