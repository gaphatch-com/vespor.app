"use client"

import { useState } from "react"
import { BookMarked, Plus } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { StatCard } from "@/components/shared/stat-card"
import { LibraryItemRow } from "@/components/library/library-item-row"
import { LibraryItemDialog } from "@/components/library/library-item-dialog"
import {
  useLibraryItems,
  type LibraryItem,
} from "@/hooks/use-library-items"
import { estimateFine, dueBadge } from "@/lib/library-items"

export default function LibraryPage() {
  const { data: items, isLoading } = useLibraryItems()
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
  const history = all.filter((i) => i.status === "RETURNED" || i.status === "LOST")

  const overdueCount = borrowed.filter(
    (i) => dueBadge(i.status, i.dueDate) === "overdue"
  ).length
  const totalFines = borrowed.reduce(
    (sum, i) => sum + estimateFine(i.dueDate, i.fineRatePerDay, i.returnedDate),
    0
  )

  return (
    <div className="cr-boot mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Library"
        subtitle={
          items
            ? `${borrowed.length} borrowed, ${wishlist.length} on your want-to-borrow list.`
            : "Track library books, due dates, and renewals."
        }
        action={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Add book
          </Button>
        }
      />

      {!isLoading && all.length > 0 ? (
        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Borrowed" value={String(borrowed.length)} />
          <StatCard
            label="Overdue"
            value={String(overdueCount)}
            hint={overdueCount > 0 ? "Renew or return soon" : undefined}
          />
          <StatCard
            label="Est. fines"
            value={`₹${totalFines.toFixed(2)}`}
            hint="Across overdue books"
          />
        </div>
      ) : null}

      <Panel
        title="Borrowed"
        headerRight={
          <span className="readout text-xs text-muted-foreground">
            {borrowed.length}
          </span>
        }
        bodyClassName="flex flex-col gap-1 p-2 pt-3"
      >
        {isLoading ? (
          <div className="flex flex-col gap-2 p-2">
            <Skeleton className="h-14 w-full rounded-md" />
            <Skeleton className="h-14 w-full rounded-md" />
          </div>
        ) : borrowed.length > 0 ? (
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
        {!isLoading && wishlist.length > 0 ? (
          <ul>
            {wishlist.map((item) => (
              <li key={item.id}>
                <LibraryItemRow item={item} onEdit={openEdit} />
              </li>
            ))}
          </ul>
        ) : !isLoading ? (
          <EmptyState
            icon={BookMarked}
            title="No books on your list"
            description="Add titles you're planning to pick up next."
            variant="row"
          />
        ) : null}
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

      <LibraryItemDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
      />
    </div>
  )
}
