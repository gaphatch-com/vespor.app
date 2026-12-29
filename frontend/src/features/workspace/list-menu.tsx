"use client"
import { useEffect, useRef, useState } from "react"
import { Check, EllipsisVertical } from "lucide-react"
import { SORTS, type Sort } from "./task-lists"

/** The ⋮ menu on a task list. Rename and delete are for your own lists. */
export function ListMenu({
  name,
  sort,
  completed,
  onSort,
  onRename,
  onDelete,
  onFirst,
  onPrint,
  onClearCompleted,
}: {
  name: string
  sort: Sort
  completed: number
  onSort: (sort: Sort) => void
  onRename?: () => void
  onDelete?: () => void
  onFirst?: () => void
  onPrint: () => void
  onClearCompleted: () => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return
      if (e.type === "pointerdown" && ref.current?.contains(e.target as Node))
        return
      setOpen(false)
    }
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", close)
    }
  }, [open])

  const item = (label: string, action?: () => void) => (
    <button
      type="button"
      disabled={!action}
      onClick={() => {
        setOpen(false)
        action?.()
      }}
    >
      {label}
    </button>
  )

  return (
    <div className="cal-menu" ref={ref}>
      <button
        type="button"
        className="cal-remove"
        aria-label={`Options for ${name}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <EllipsisVertical size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="cal-menu-items">
          <p>Sort by</p>
          {SORTS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={sort === id}
              onClick={() => {
                setOpen(false)
                onSort(id)
              }}
            >
              {label}
              {sort === id && <Check size={14} aria-hidden="true" />}
            </button>
          ))}
          <hr />
          {item("Rename list", onRename)}
          {item("Delete list", onDelete)}
          {item("Move list to first position", onFirst)}
          <hr />
          {item("Print list", onPrint)}
          {item(
            "Delete all completed tasks",
            completed ? onClearCompleted : undefined
          )}
        </div>
      )}
    </div>
  )
}
