"use client"
import { useEffect, useRef, useState } from "react"
import {
  ArrowUpRight,
  BookOpen,
  ListTodo,
  NotebookPen,
  Search,
} from "lucide-react"
import { Modal } from "./components"
import type { Data, Page } from "./model"

type Result = { id: string; title: string; page: Page; kind: string }
export function WorkspaceSearch({
  data,
  ready,
  onClose,
  onSelect,
}: {
  data: Data
  ready: boolean
  onClose: () => void
  onSelect: (page: Page, query: string) => void
}) {
  const [query, setQuery] = useState("")
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    input.current?.focus()
  }, [])
  const all: Result[] = [
    ...data.tasks.map((t) => ({
      id: `task-${t.id}`,
      title: t.title,
      page: "Tasks" as Page,
      kind: t.completed ? "Completed task" : "Task",
    })),
    ...data.subjects.map((s) => ({
      id: `subject-${s.id}`,
      title: s.name,
      page: "Subjects" as Page,
      kind: "Subject",
    })),
    ...data.notes.map((n) => ({
      id: `note-${n.id}`,
      title: n.title,
      page: "Notes" as Page,
      kind: "Note",
    })),
  ]
  const results = all
    .filter((r) =>
      r.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
    )
    .slice(0, 12)
  return (
    <Modal title="Search your workspace" onClose={onClose}>
      <div className="dw-search-popup">
        <label>
          <Search size={19} />
          <input
            ref={input}
            aria-label="Search tasks, subjects and notes"
            placeholder="Search tasks, subjects, notes…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="dw-search-results" aria-label="Search results">
          {!ready ? (
            <p role="status">Your workspace data is still loading.</p>
          ) : results.length ? (
            results.map((r) => (
              <button key={r.id} onClick={() => onSelect(r.page, r.title)}>
                {r.page === "Tasks" ? (
                  <ListTodo size={19} />
                ) : r.page === "Subjects" ? (
                  <BookOpen size={19} />
                ) : (
                  <NotebookPen size={19} />
                )}
                <span>
                  <strong>{r.title}</strong>
                  <small>{r.kind}</small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            ))
          ) : (
            <p role="status">
              {query.trim()
                ? `No matches for “${query}”.`
                : "Add tasks, subjects or notes to start searching."}
            </p>
          )}
        </div>
        <footer>
          <span>
            {query.trim() ? "Matching titles" : "Recently loaded items"}
          </span>
          <span>Esc to close</span>
        </footer>
      </div>
    </Modal>
  )
}
