"use client"
import { useEffect, useRef, useState } from "react"
import { Plus, X } from "lucide-react"
import { TaskRow } from "./components"
import type { Task } from "./model"
import {
  emptyStore,
  listOf,
  PERSONAL,
  sectionOf,
  type ListStore,
  type Named,
} from "./task-lists"
import type { Workspace } from "./use-workspace"

const KEY = "vespor-task-lists"

/** One input that submits on Enter; clears only when `onAdd` succeeds. */
function QuickAdd({
  label,
  placeholder,
  disabled,
  onAdd,
}: {
  label: string
  placeholder: string
  disabled?: boolean
  onAdd: (value: string, key: string) => boolean | Promise<boolean>
}) {
  const [value, setValue] = useState("")
  // Kept until the save is confirmed, so a retry cannot add the task twice.
  const key = useRef(crypto.randomUUID())
  return (
    <form
      className="cal-quick"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!value.trim() || disabled) return
        if (!(await onAdd(value.trim(), key.current))) return
        key.current = crypto.randomUUID()
        setValue("")
      }}
    >
      <Plus size={16} aria-hidden="true" />
      <input
        aria-label={label}
        placeholder={placeholder}
        maxLength={120}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </form>
  )
}

function Remove({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="cal-remove"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <X size={14} aria-hidden="true" />
    </button>
  )
}

/** Tasks inside the calendar: lists on the left, sections inside each list. */
export function TasksBoard({ w }: { w: Workspace }) {
  const [store, setStore] = useState<ListStore>(() => {
    try {
      return {
        ...emptyStore,
        ...JSON.parse(localStorage.getItem(KEY) ?? "{}"),
      }
    } catch {
      return emptyStore
    }
  })
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(store)), [store])

  // `create` returns no id, so the new task is placed once it shows up.
  const pending = useRef<{
    title: string
    known: Set<string>
    list: string
    section?: string
  } | null>(null)
  useEffect(() => {
    const wanted = pending.current
    if (!wanted) return
    const task = w.data.tasks.find(
      (t) => !wanted.known.has(t.id) && t.title === wanted.title
    )
    if (!task) return
    pending.current = null
    setStore((s) => ({
      ...s,
      place: {
        ...s.place,
        [task.id]: { list: wanted.list, section: wanted.section },
      },
    }))
  }, [w.data.tasks])

  const subjects = new Set(w.data.subjects.map((s) => s.id))
  const lists: (Named & { custom?: boolean })[] = [
    { id: PERSONAL, name: "Personal" },
    ...store.lists.map((l) => ({ ...l, custom: true })),
    ...w.data.subjects,
  ]
  const inList = (id: string) =>
    w.data.tasks.filter((t) => listOf(t, store, subjects) === id)
  const shown = lists.filter((l) => !store.hidden.includes(l.id))

  async function addTask(
    title: string,
    key: string,
    list: string,
    section?: string
  ) {
    pending.current = {
      title,
      known: new Set(w.data.tasks.map((t) => t.id)),
      list,
      section,
    }
    const saved = await w.create(
      "tasks",
      {
        title,
        subjectId: subjects.has(list) ? list : null,
        priority: "MEDIUM",
        dueAt: null,
      },
      key
    )
    if (!saved) pending.current = null
    return saved
  }

  const rows = (tasks: Task[]) =>
    tasks.map((t) => <TaskRow key={t.id} task={t} w={w} />)

  return (
    <div className="cal-tasks">
      <aside className="cal-lists" aria-label="Task lists">
        <button
          type="button"
          className="cal-all"
          onClick={() => setStore((s) => ({ ...s, hidden: [] }))}
        >
          All tasks
        </button>
        <h2>Lists</h2>
        {lists.map((l) => (
          <label key={l.id}>
            <input
              type="checkbox"
              checked={!store.hidden.includes(l.id)}
              onChange={(e) =>
                setStore((s) => ({
                  ...s,
                  hidden: e.target.checked
                    ? s.hidden.filter((id) => id !== l.id)
                    : [...s.hidden, l.id],
                }))
              }
            />
            <span>{l.name}</span>
            <small>{inList(l.id).filter((t) => !t.completed).length}</small>
          </label>
        ))}
        <QuickAdd
          label="Create new list"
          placeholder="Create new list"
          onAdd={(name) => {
            const id = crypto.randomUUID()
            setStore((s) => ({ ...s, lists: [...s.lists, { id, name }] }))
            return true
          }}
        />
      </aside>

      <div className="cal-board">
        {shown.map((l) => {
          const tasks = inList(l.id)
          const open = tasks.filter((t) => !t.completed)
          const done = tasks.filter((t) => t.completed)
          const sections = store.sections[l.id] ?? []
          return (
            <section key={l.id} className="cal-list" aria-label={l.name}>
              <header>
                <h2>{l.name}</h2>
                {l.custom && (
                  <Remove
                    label={`Delete list ${l.name}`}
                    onClick={() =>
                      setStore((s) => ({
                        ...s,
                        lists: s.lists.filter((x) => x.id !== l.id),
                      }))
                    }
                  />
                )}
              </header>
              <div className="cal-list-items">
                <QuickAdd
                  label={`Add a task to ${l.name}`}
                  placeholder="Add a task"
                  disabled={w.busy}
                  onAdd={(title, key) => addTask(title, key, l.id)}
                />
                {rows(open.filter((t) => !sectionOf(t, store, l.id)))}
                {!open.length && !sections.length && (
                  <p className="cal-list-empty">
                    {done.length ? "All tasks complete" : "No tasks yet"}
                  </p>
                )}
                {sections.map((section) => (
                  <div key={section.id} className="cal-section">
                    <header>
                      <h3>{section.name}</h3>
                      <Remove
                        label={`Delete section ${section.name}`}
                        onClick={() =>
                          setStore((s) => ({
                            ...s,
                            sections: {
                              ...s.sections,
                              [l.id]: sections.filter(
                                (x) => x.id !== section.id
                              ),
                            },
                          }))
                        }
                      />
                    </header>
                    {rows(
                      open.filter(
                        (t) => sectionOf(t, store, l.id) === section.id
                      )
                    )}
                    <QuickAdd
                      label={`Add a task to section ${section.name}`}
                      placeholder="Add a task"
                      disabled={w.busy}
                      onAdd={(title, key) =>
                        addTask(title, key, l.id, section.id)
                      }
                    />
                  </div>
                ))}
                <QuickAdd
                  label={`Add a section to ${l.name}`}
                  placeholder="Add section"
                  onAdd={(name) => {
                    const id = crypto.randomUUID()
                    setStore((s) => ({
                      ...s,
                      sections: {
                        ...s.sections,
                        [l.id]: [...sections, { id, name }],
                      },
                    }))
                    return true
                  }}
                />
                {done.length > 0 && (
                  <details>
                    <summary>Completed ({done.length})</summary>
                    {rows(done)}
                  </details>
                )}
              </div>
            </section>
          )
        })}
        {!shown.length && (
          <p className="cal-list-empty">Tick a list to show it.</p>
        )}
      </div>
    </div>
  )
}
