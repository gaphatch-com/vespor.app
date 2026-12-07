"use client"
import { useEffect, useRef, useState } from "react"
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleCheck,
  ListPlus,
  Plus,
  Star,
  X,
} from "lucide-react"
import { Modal, TaskRow } from "./components"
import { ListMenu } from "./list-menu"
import { TaskDialog, type NewTask } from "./task-dialog"
import type { Task } from "./model"
import {
  listOf,
  moveBefore,
  nextDue,
  parentOf,
  PERSONAL,
  sectionOf,
  sortTasks,
  type Named,
} from "./task-lists"
import { useTaskBoard } from "./use-task-board"
import type { Workspace } from "./use-workspace"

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

/** Names a new list, or a new section inside a chosen list. */
function NewGroup({
  kind,
  current,
  lists,
  onSave,
  onClose,
}: {
  kind: "list" | "section"
  /** Set when renaming. */
  current?: string
  lists: Named[]
  onSave: (name: string, list: string) => void
  onClose: () => void
}) {
  return (
    <Modal title={current ? `Rename ${kind}` : `New ${kind}`} onClose={onClose}>
      <form
        className="dw-form"
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const name = String(form.get("name")).trim()
          if (!name) return
          onSave(name, String(form.get("list")))
          onClose()
        }}
      >
        <label>
          Name
          <input
            name="name"
            required
            maxLength={60}
            autoFocus
            defaultValue={current}
          />
        </label>
        {kind === "section" && (
          <label>
            In list
            <select name="list">
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="submit" className="cal-today">
          {current ? "Save" : `Create ${kind}`}
        </button>
      </form>
    </Modal>
  )
}

/** Tasks inside the calendar: lists on the left, sections inside each list. */
export function TasksBoard({ w }: { w: Workspace }) {
  const [store, setStore, status] = useTaskBoard(w.preview)
  const [starredOnly, setStarredOnly] = useState(false)
  const [creating, setCreating] = useState<"task" | "list" | "section" | null>(
    null
  )
  const [menu, setMenu] = useState(false)
  const [renaming, setRenaming] = useState<Named | null>(null)
  const [printing, setPrinting] = useState<string | null>(null)
  useEffect(() => {
    if (!printing) return
    window.print()
    setPrinting(null)
  }, [printing])

  // `create` returns no id, so the new task is placed once it shows up.
  const pending = useRef<{
    title: string
    known: Set<string>
    list: string
    section?: string
    parent?: string
    repeat?: NewTask["repeat"]
  } | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)
  const [subFor, setSubFor] = useState<string | null>(null)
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
      repeat: wanted.repeat
        ? { ...s.repeat, [task.id]: wanted.repeat }
        : s.repeat,
      place: {
        ...s.place,
        [task.id]: {
          list: wanted.list,
          section: wanted.section,
          parent: wanted.parent,
        },
      },
    }))
  }, [w.data.tasks, setStore])

  const subjects = new Set(w.data.subjects.map((s) => s.id))
  const lists: (Named & { custom?: boolean })[] = [
    { id: PERSONAL, name: "Personal" },
    ...store.lists.map((l) => ({ ...l, custom: true })),
    ...w.data.subjects,
  ]
  const inList = (id: string) =>
    w.data.tasks.filter(
      (t) =>
        listOf(t, store, subjects) === id &&
        (!starredOnly || store.starred.includes(t.id))
    )
  const rank = (id: string) => {
    const at = store.front.indexOf(id)
    return at < 0 ? store.front.length : at
  }
  const shown = lists
    .filter(
      (l) =>
        !store.hidden.includes(l.id) && (!starredOnly || inList(l.id).length)
    )
    .sort((a, b) => rank(a.id) - rank(b.id))

  function addList(name: string) {
    const id = crypto.randomUUID()
    setStore((s) => ({ ...s, lists: [...s.lists, { id, name }] }))
  }
  function addSection(name: string, list: string) {
    const id = crypto.randomUUID()
    setStore((s) => ({
      ...s,
      hidden: s.hidden.filter((x) => x !== list),
      sections: {
        ...s.sections,
        [list]: [...(s.sections[list] ?? []), { id, name }],
      },
    }))
  }

  async function clearCompleted(name: string, tasks: Task[]) {
    const done = tasks.filter((t) => t.completed)
    const what = `${done.length} completed task${done.length > 1 ? "s" : ""}`
    if (!window.confirm(`Delete ${what} in ${name}? This cannot be undone.`))
      return
    for (const t of done) if (!(await w.remove("tasks", t.id))) return
  }

  async function addTask(
    title: string,
    key: string,
    list: string,
    section?: string,
    parent?: string,
    extra: Partial<NewTask> = {}
  ) {
    pending.current = {
      title,
      known: new Set(w.data.tasks.map((t) => t.id)),
      list,
      section,
      parent,
      repeat: extra.repeat,
    }
    const saved = await w.create(
      "tasks",
      {
        title,
        subjectId: subjects.has(list) ? list : null,
        priority: "MEDIUM",
        dueAt: extra.dueAt ?? null,
        details: extra.details ?? null,
      },
      key
    )
    if (!saved) pending.current = null
    return saved
  }

  // A finished repeating task is followed by the next one in the series.
  const rolling = useRef(false)
  useEffect(() => {
    if (status !== "ready" || w.busy || rolling.current) return
    const done = w.data.tasks.find(
      (t) => t.completed && t.dueAt && store.repeat[t.id]
    )
    if (!done) return
    rolling.current = true
    const at = store.place[done.id]
    void addTask(
      done.title,
      // Fixed per task, so two open tabs cannot create it twice.
      `repeat-${done.id}`,
      listOf(done, store, subjects),
      at?.section,
      at?.parent,
      {
        repeat: store.repeat[done.id],
        dueAt: nextDue(done.dueAt!, store.repeat[done.id]),
        details: done.details,
      }
    ).then((saved) => {
      rolling.current = false
      if (saved)
        setStore((s) => {
          const repeat = { ...s.repeat }
          delete repeat[done.id]
          return { ...s, repeat }
        })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.data.tasks, w.busy, status, store.repeat])

  const row = (t: Task, list: string, children: Task[] | null) => {
    const starred = store.starred.includes(t.id)
    return (
      <div key={t.id}>
        <div className="cal-starrow">
          <TaskRow task={t} w={w} />
          {children && !t.completed && (
            <button
              type="button"
              className="cal-star"
              aria-label={`Add subtask to ${t.title}`}
              title="Add subtask"
              onClick={() => setSubFor(subFor === t.id ? null : t.id)}
            >
              <ListPlus size={16} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className={`cal-star ${starred ? "active" : ""}`}
            aria-label={`${starred ? "Unstar" : "Star"} ${t.title}`}
            aria-pressed={starred}
            onClick={() =>
              setStore((s) => ({
                ...s,
                starred: starred
                  ? s.starred.filter((id) => id !== t.id)
                  : [...s.starred, t.id],
              }))
            }
          >
            <Star size={16} aria-hidden="true" />
          </button>
        </div>
        {t.details && <p className="cal-details">{t.details}</p>}
        {(children?.length || subFor === t.id) && (
          <div className="cal-subtasks">
            {children?.map((c) => row(c, list, null))}
            {subFor === t.id && (
              <QuickAdd
                label={`New subtask of ${t.title}`}
                placeholder="Add a subtask"
                disabled={w.busy}
                onAdd={(title, key) =>
                  addTask(title, key, list, undefined, t.id)
                }
              />
            )}
          </div>
        )}
      </div>
    )
  }
  /** Top-level rows, each followed by its subtasks. */
  const rows = (tasks: Task[], list: string, all: Task[]) =>
    tasks.map((t) =>
      row(
        t,
        list,
        all.filter((c) => parentOf(c, store, all) === t.id)
      )
    )

  if (status === "loading")
    return <p className="cal-list-empty">Loading your lists…</p>

  return (
    <div className="cal-tasks">
      {store.closed ? (
        <button
          type="button"
          className="cal-remove"
          aria-label="Show lists panel"
          title="Show lists panel"
          onClick={() => setStore((s) => ({ ...s, closed: false }))}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      ) : (
        <aside className="cal-lists" aria-label="Task lists">
          <div className="cal-lists-top">
            <button
              type="button"
              className="cal-today"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <Plus size={16} aria-hidden="true" />
              Create
            </button>
            <button
              type="button"
              className="cal-remove"
              aria-label="Hide lists panel"
              title="Hide lists panel"
              onClick={() => setStore((s) => ({ ...s, closed: true }))}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
          </div>
          {menu && (
            <div className="cal-create">
              {(["task", "list", "section"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => {
                    setMenu(false)
                    setCreating(kind)
                  }}
                >
                  New {kind}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className={`cal-all ${starredOnly ? "" : "active"}`}
            aria-pressed={!starredOnly}
            onClick={() => {
              setStarredOnly(false)
              setStore((s) => ({ ...s, hidden: [] }))
            }}
          >
            <CircleCheck size={16} aria-hidden="true" />
            All tasks
          </button>
          <button
            type="button"
            className={`cal-all ${starredOnly ? "active" : ""}`}
            aria-pressed={starredOnly}
            onClick={() => setStarredOnly(true)}
          >
            <Star size={16} aria-hidden="true" />
            Starred
          </button>
          <button
            type="button"
            className="cal-group"
            aria-expanded={!store.folded}
            onClick={() => setStore((s) => ({ ...s, folded: !s.folded }))}
          >
            Lists
            {store.folded ? (
              <ChevronDown size={16} aria-hidden="true" />
            ) : (
              <ChevronUp size={16} aria-hidden="true" />
            )}
          </button>
          {!store.folded &&
            lists.map((l) => (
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
          <button
            type="button"
            className="cal-newlist"
            onClick={() => setCreating("list")}
          >
            <Plus size={13} aria-hidden="true" />
            Create new list
          </button>
        </aside>
      )}

      <div className="cal-board">
        {status === "failed" && (
          <p role="alert" className="cal-list-empty">
            Your lists couldn&apos;t be saved or loaded. Reload to try again.
          </p>
        )}
        {shown.map((l) => {
          const sort = store.sort[l.id] ?? "order"
          const tasks = sortTasks(inList(l.id), sort, store.starred)
          const top = tasks.filter((t) => !parentOf(t, store, tasks))
          const open = top.filter((t) => !t.completed)
          const done = top.filter((t) => t.completed)
          const sections = store.sections[l.id] ?? []
          return (
            <section
              key={l.id}
              className={`cal-list ${printing === l.id ? "is-printing" : ""}`}
              aria-label={l.name}
              onDragOver={(e) => dragging && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (!dragging) return
                const order = shown.map((x) => x.id)
                setStore((s) => ({
                  ...s,
                  front: moveBefore(order, dragging, l.id),
                }))
                setDragging(null)
              }}
            >
              <header
                className="cal-drag"
                draggable
                title="Drag to move this list"
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move"
                  e.dataTransfer.setData("text/plain", l.id)
                  setDragging(l.id)
                }}
                onDragEnd={() => setDragging(null)}
              >
                <h2>{l.name}</h2>
                <ListMenu
                  name={l.name}
                  sort={sort}
                  completed={tasks.filter((t) => t.completed).length}
                  onSort={(next) =>
                    setStore((s) => ({
                      ...s,
                      sort: { ...s.sort, [l.id]: next },
                    }))
                  }
                  onRename={l.custom ? () => setRenaming(l) : undefined}
                  onDelete={
                    l.custom
                      ? () => {
                          if (
                            window.confirm(
                              `Delete the list ${l.name}? Its tasks move to Personal.`
                            )
                          )
                            setStore((s) => ({
                              ...s,
                              lists: s.lists.filter((x) => x.id !== l.id),
                            }))
                        }
                      : undefined
                  }
                  onFirst={
                    shown[0].id === l.id
                      ? undefined
                      : () =>
                          setStore((s) => ({
                            ...s,
                            front: [l.id, ...s.front.filter((x) => x !== l.id)],
                          }))
                  }
                  onPrint={() => setPrinting(l.id)}
                  onClearCompleted={() => void clearCompleted(l.name, tasks)}
                />
              </header>
              <div className="cal-list-items">
                <QuickAdd
                  label={`Add a task to ${l.name}`}
                  placeholder="Add a task"
                  disabled={w.busy}
                  onAdd={(title, key) => addTask(title, key, l.id)}
                />
                {rows(
                  open.filter((t) => !sectionOf(t, store, l.id)),
                  l.id,
                  tasks
                )}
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
                      ),
                      l.id,
                      tasks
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
                    addSection(name, l.id)
                    return true
                  }}
                />
                {done.length > 0 && (
                  <details>
                    <summary>Completed ({done.length})</summary>
                    {rows(done, l.id, tasks)}
                  </details>
                )}
              </div>
            </section>
          )
        })}
        {!shown.length && (
          <p className="cal-list-empty">
            {starredOnly ? "No starred tasks yet." : "Tick a list to show it."}
          </p>
        )}
      </div>
      {renaming && (
        <NewGroup
          kind="list"
          current={renaming.name}
          lists={lists}
          onSave={(name) =>
            setStore((s) => ({
              ...s,
              lists: s.lists.map((x) =>
                x.id === renaming.id ? { ...x, name } : x
              ),
            }))
          }
          onClose={() => setRenaming(null)}
        />
      )}
      {creating === "task" && (
        <TaskDialog
          lists={lists}
          onSave={(task, key) =>
            addTask(task.title, key, task.list, undefined, undefined, task)
          }
          onClose={() => setCreating(null)}
        />
      )}
      {(creating === "list" || creating === "section") && (
        <NewGroup
          kind={creating}
          lists={lists}
          onSave={(name, list) =>
            creating === "list" ? addList(name) : addSection(name, list)
          }
          onClose={() => setCreating(null)}
        />
      )}
    </div>
  )
}
