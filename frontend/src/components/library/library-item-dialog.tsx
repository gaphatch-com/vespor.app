"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/control/panel"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  useCreateLibraryItem,
  useUpdateLibraryItem,
  useDeleteLibraryItem,
  LIBRARY_ITEM_STATUSES,
  type LibraryItemStatus,
  type LibraryItem,
} from "@/features/library/hooks/use-library-items"
import { fieldClass } from "@/lib/field"

const STATUS_LABELS: Record<LibraryItemStatus, string> = {
  WISHLIST: "Want to borrow",
  BORROWED: "Borrowed",
  RETURNED: "Returned",
  LOST: "Lost",
}


function toDateInput(iso: string | null) {
  if (!iso) return ""
  return new Date(iso).toISOString().slice(0, 10)
}

export function LibraryItemDialog({
  open,
  onOpenChange,
  item,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item?: LibraryItem | null
}) {
  const isEdit = Boolean(item)
  const create = useCreateLibraryItem()
  const update = useUpdateLibraryItem()
  const del = useDeleteLibraryItem()
  const confirm = useConfirm()

  const [title, setTitle] = useState("")
  const [author, setAuthor] = useState("")
  const [library, setLibrary] = useState("")
  const [status, setStatus] = useState<LibraryItemStatus>("WISHLIST")
  const [borrowedDate, setBorrowedDate] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [fineRatePerDay, setFineRatePerDay] = useState("")
  const [notes, setNotes] = useState("")

  useEffect(() => {
    if (open) {
      setTitle(item?.title ?? "")
      setAuthor(item?.author ?? "")
      setLibrary(item?.library ?? "")
      setStatus(item?.status ?? "WISHLIST")
      setBorrowedDate(toDateInput(item?.borrowedDate ?? null))
      setDueDate(toDateInput(item?.dueDate ?? null))
      setFineRatePerDay(
        item?.fineRatePerDay != null ? String(item.fineRatePerDay) : ""
      )
      setNotes(item?.notes ?? "")
    }
  }, [open, item])

  const pending = create.isPending || update.isPending || del.isPending

  async function onSubmit() {
    if (!title.trim()) {
      toast.error("Title is required")
      return
    }
    const rate = fineRatePerDay.trim() ? Number(fineRatePerDay) : undefined
    if (rate !== undefined && (Number.isNaN(rate) || rate < 0)) {
      toast.error("Fine rate must be a positive number")
      return
    }
    try {
      if (isEdit && item) {
        await update.mutateAsync({
          id: item.id,
          title: title.trim(),
          author: author.trim() || null,
          library: library.trim() || null,
          status,
          borrowedDate: borrowedDate || null,
          dueDate: dueDate || null,
          fineRatePerDay: rate ?? null,
          notes: notes.trim() || null,
        })
        toast.success("Book updated")
      } else {
        await create.mutateAsync({
          title: title.trim(),
          author: author.trim() || undefined,
          library: library.trim() || undefined,
          status,
          borrowedDate: borrowedDate || undefined,
          dueDate: dueDate || undefined,
          fineRatePerDay: rate,
          notes: notes.trim() || undefined,
        })
        toast.success("Book added")
      }
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong")
    }
  }

  async function onDelete() {
    if (!item) return
    const ok = await confirm({
      title: "Remove this book?",
      description: `"${item.title}" will be removed from your library list.`,
      confirmLabel: "Remove",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(item.id)
      toast.success("Book removed")
      onOpenChange(false)
    } catch {
      toast.error("Couldn't remove")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit book" : "Add book"}</DialogTitle>
        </DialogHeader>

        <Panel bodyClassName="p-4">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 flex flex-col gap-1.5">
                <label htmlFor="lib-title" className="label-mono">
                  Title
                </label>
                <Input
                  id="lib-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Clean Code"
                  autoFocus
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="lib-author" className="label-mono">
                  Author
                </label>
                <Input
                  id="lib-author"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g. Robert C. Martin"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="lib-branch" className="label-mono">
                  Library / branch
                </label>
                <Input
                  id="lib-branch"
                  value={library}
                  onChange={(e) => setLibrary(e.target.value)}
                  placeholder="e.g. Central Library"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label-mono">Status</label>
              <div className="flex flex-wrap gap-2">
                {LIBRARY_ITEM_STATUSES.map((s) => (
                  <Button
                    key={s}
                    type="button"
                    size="sm"
                    variant={status === s ? "default" : "secondary"}
                    onClick={() => setStatus(s)}
                    className="pressable text-xs"
                  >
                    {STATUS_LABELS[s]}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="lib-borrowed" className="label-mono">
                  Borrowed date
                </label>
                <input
                  id="lib-borrowed"
                  type="date"
                  value={borrowedDate}
                  onChange={(e) => setBorrowedDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="lib-due" className="label-mono">
                  Due date
                </label>
                <input
                  id="lib-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="lib-fine" className="label-mono">
                Fine rate per day (optional)
              </label>
              <Input
                id="lib-fine"
                type="number"
                min="0"
                step="0.5"
                value={fineRatePerDay}
                onChange={(e) => setFineRatePerDay(e.target.value)}
                placeholder="e.g. 2 (₹/day after due date)"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="lib-notes" className="label-mono">
                Notes
              </label>
              <textarea
                id="lib-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Call number, renewal terms, reservation info…"
                rows={3}
                className={fieldClass}
              />
            </div>
          </div>
        </Panel>

        <div className="flex items-center justify-between gap-2">
          {isEdit ? (
            <Button
              variant="ghost"
              onClick={onDelete}
              disabled={pending}
              className="pressable text-destructive"
            >
              Remove
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={pending}
              className="pressable"
            >
              Cancel
            </Button>
            <Button onClick={onSubmit} disabled={pending} className="pressable">
              {pending ? "Saving…" : isEdit ? "Save" : "Add book"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
