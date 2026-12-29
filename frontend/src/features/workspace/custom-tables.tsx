"use client"
import { useState } from "react"
import { Plus, Trash2, X } from "lucide-react"
import { Modal } from "./components"
import type { CustomTable } from "./task-lists"
import { useTaskBoard } from "./use-task-board"
import type { Workspace } from "./use-workspace"

const MAX_COLUMNS = 12
const MAX_ROWS = 60

const blank = (columns: number) => Array<string>(columns).fill("")

/** Tables the student names and shapes: study plans, exams, anything. */
export function CustomTables({ w }: { w: Workspace }) {
  const [store, setStore, status] = useTaskBoard(w.preview)
  const [creating, setCreating] = useState(false)
  const ready = status === "ready"

  const change = (id: string, edit: (t: CustomTable) => CustomTable) =>
    setStore((old) => ({
      ...old,
      tables: old.tables.map((t) => (t.id === id ? edit(t) : t)),
    }))

  function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const columns = Number(form.get("columns"))
    const rows = Number(form.get("rows"))
    const table: CustomTable = {
      id: crypto.randomUUID(),
      name: String(form.get("name")).trim() || "Untitled table",
      columns: Array.from({ length: columns }, (_, i) => `Column ${i + 1}`),
      rows: Array.from({ length: rows }, () => blank(columns)),
    }
    setStore((old) => ({ ...old, tables: [...old.tables, table] }))
    setCreating(false)
  }

  return (
    <section className="tt-wrap" aria-label="My tables">
      <div className="tt-tools tt-mine">
        <h2>My tables</h2>
        <button
          type="button"
          disabled={!ready}
          onClick={() => setCreating(true)}
        >
          <Plus size={15} aria-hidden="true" /> New table
        </button>
      </div>
      {status === "failed" && (
        <p role="alert">Your tables could not be loaded or saved.</p>
      )}
      {store.tables.map((t) => (
        <article key={t.id} className="tt-custom">
          <header>
            <input
              aria-label="Table name"
              value={t.name}
              maxLength={120}
              onChange={(e) =>
                change(t.id, (x) => ({ ...x, name: e.target.value }))
              }
            />
            <div className="tt-tools">
              <button
                type="button"
                disabled={t.rows.length >= MAX_ROWS}
                onClick={() =>
                  change(t.id, (x) => ({
                    ...x,
                    rows: [...x.rows, blank(x.columns.length)],
                  }))
                }
              >
                Add row
              </button>
              <button
                type="button"
                disabled={t.columns.length >= MAX_COLUMNS}
                onClick={() =>
                  change(t.id, (x) => ({
                    ...x,
                    columns: [...x.columns, `Column ${x.columns.length + 1}`],
                    rows: x.rows.map((row) => [...row, ""]),
                  }))
                }
              >
                Add column
              </button>
              <button
                type="button"
                aria-label={`Delete table ${t.name}`}
                onClick={() => {
                  if (window.confirm(`Delete the table "${t.name}"?`))
                    setStore((old) => ({
                      ...old,
                      tables: old.tables.filter((x) => x.id !== t.id),
                    }))
                }}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </div>
          </header>
          <div className="tt-scroll">
            <table className="tt tt-free">
              <thead>
                <tr>
                  {t.columns.map((name, c) => (
                    <th key={c} scope="col">
                      <input
                        aria-label={`Column ${c + 1} name`}
                        value={name}
                        maxLength={120}
                        onChange={(e) =>
                          change(t.id, (x) => ({
                            ...x,
                            columns: x.columns.map((v, i) =>
                              i === c ? e.target.value : v
                            ),
                          }))
                        }
                      />
                      {t.columns.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove column ${c + 1}`}
                          onClick={() =>
                            change(t.id, (x) => ({
                              ...x,
                              columns: x.columns.filter((_, i) => i !== c),
                              rows: x.rows.map((row) =>
                                row.filter((_, i) => i !== c)
                              ),
                            }))
                          }
                        >
                          <X size={13} aria-hidden="true" />
                        </button>
                      )}
                    </th>
                  ))}
                  <th className="tt-end">
                    <span className="tt-hidden">Remove row</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {t.rows.map((row, r) => (
                  <tr key={r}>
                    {t.columns.map((_, c) => (
                      <td key={c}>
                        <textarea
                          aria-label={`Row ${r + 1}, column ${c + 1}`}
                          value={row[c] ?? ""}
                          maxLength={500}
                          rows={2}
                          onChange={(e) =>
                            change(t.id, (x) => ({
                              ...x,
                              rows: x.rows.map((line, i) =>
                                i === r
                                  ? x.columns.map((_, j) =>
                                      j === c ? e.target.value : (line[j] ?? "")
                                    )
                                  : line
                              ),
                            }))
                          }
                        />
                      </td>
                    ))}
                    <td className="tt-end">
                      <button
                        type="button"
                        aria-label={`Remove row ${r + 1}`}
                        onClick={() =>
                          change(t.id, (x) => ({
                            ...x,
                            rows: x.rows.filter((_, i) => i !== r),
                          }))
                        }
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ))}
      {creating && (
        <Modal title="New table" onClose={() => setCreating(false)}>
          <form onSubmit={create} className="dw-form">
            <label>
              Name
              <input
                name="name"
                placeholder="e.g. Exam plan"
                maxLength={120}
                required
                autoFocus
              />
            </label>
            <div className="dw-form-grid">
              <label>
                Rows
                <input
                  name="rows"
                  type="number"
                  min="1"
                  max={MAX_ROWS}
                  defaultValue="5"
                  required
                />
              </label>
              <label>
                Columns
                <input
                  name="columns"
                  type="number"
                  min="1"
                  max={MAX_COLUMNS}
                  defaultValue="4"
                  required
                />
              </label>
            </div>
            <footer>
              <button
                type="button"
                className="dw-button secondary"
                onClick={() => setCreating(false)}
              >
                Cancel
              </button>
              <button className="dw-button">Create table</button>
            </footer>
          </form>
        </Modal>
      )}
    </section>
  )
}
