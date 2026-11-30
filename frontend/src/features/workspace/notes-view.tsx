"use client"
import { useEffect, useState } from "react"
import { useEditor, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { Bold, Italic, List, Save, Trash2 } from "lucide-react"
import { api, type Workspace } from "./use-workspace"
import { subjectName, type Entity, type Note } from "./model"
import { AddButton, Empty, PageTitle } from "./components"
export function NotesView({
  w,
  add,
  search,
  onDirtyChange,
}: {
  w: Workspace
  add: (e: Entity) => void
  search: string
  onDirtyChange: (dirty: boolean) => void
}) {
  const [dirty, setDirty] = useState(false)
  const [id, setId] = useState(w.data.notes[0]?.id ?? "")
  useEffect(() => {
    if (!search) return
    const match = w.data.notes.find((n) =>
      n.title.toLowerCase().includes(search.toLowerCase())
    )
    if (match) setId(match.id)
  }, [search, w.data.notes])
  const note =
    (search
      ? w.data.notes.find((n) =>
          n.title.toLowerCase().includes(search.toLowerCase())
        )
      : w.data.notes.find((n) => n.id === id)) ?? w.data.notes[0]
  return (
    <>
      <PageTitle
        eyebrow="A place for what you're learning"
        title="Notes"
        description="Keep your ideas and course notes in one place."
        action={<AddButton onClick={() => add("notes")}>New note</AddButton>}
      />
      <div className="dw-notebook">
        <aside>
          <span className="dw-eyebrow">YOUR NOTES</span>
          {w.data.notes
            .filter((n) => n.title.toLowerCase().includes(search.toLowerCase()))
            .map((n) => (
              <button
                key={n.id}
                className={n.id === note?.id ? "selected" : ""}
                onClick={() => {
                  if (
                    n.id !== note?.id &&
                    dirty &&
                    !window.confirm("Leave without saving your note?")
                  )
                    return
                  setId(n.id)
                }}
              >
                <strong>{n.title}</strong>
                <span>{subjectName(w.data, n.subjectId)}</span>
              </button>
            ))}
          {!w.data.notes.length && <Empty>Your first idea goes here.</Empty>}
        </aside>
        {note ? (
          <NoteEditor
            key={note.id}
            note={note}
            w={w}
            onDirtyChange={onDirtyChange}
            onLocalDirtyChange={setDirty}
          />
        ) : (
          <Empty>Create a note to start writing.</Empty>
        )}
      </div>
    </>
  )
}
function NoteEditor({
  note,
  w,
  onDirtyChange,
  onLocalDirtyChange,
}: {
  note: Note
  w: Workspace
  onDirtyChange: (dirty: boolean) => void
  onLocalDirtyChange: (dirty: boolean) => void
}) {
  const [title, setTitle] = useState(note.title)
  const [dirty, setDirty] = useState(false)
  const [loading, setLoading] = useState(!w.preview)
  const [error, setError] = useState("")
  const editor = useEditor({
    extensions: [StarterKit],
    immediatelyRender: false,
    content: note.content ?? { type: "doc", content: [{ type: "paragraph" }] },
    onUpdate: () => setDirty(true),
    editorProps: {
      attributes: { "aria-label": "Note content", class: "dw-note-content" },
    },
  })
  useEffect(() => {
    if (w.preview || !editor) return
    let active = true
    api<Note>(`notes/${note.id}`)
      .then((n) => {
        if (active) {
          editor.commands.setContent(
            n.content ?? { type: "doc", content: [{ type: "paragraph" }] }
          )
          setDirty(false)
          setLoading(false)
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message)
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [note.id, w.preview, editor])
  useEffect(() => {
    onDirtyChange(dirty)
    onLocalDirtyChange(dirty)
    const preventLoss = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    if (dirty) window.addEventListener("beforeunload", preventLoss)
    return () => {
      onDirtyChange(false)
      onLocalDirtyChange(false)
      window.removeEventListener("beforeunload", preventLoss)
    }
  }, [dirty, onDirtyChange, onLocalDirtyChange])
  useEffect(() => {
    editor?.setEditable(!loading && !error)
  }, [editor, loading, error])
  if (!editor) return <Empty>Opening your notebook…</Empty>
  return (
    <section className="dw-note-editor">
      <header>
        <span>{subjectName(w.data, note.subjectId)}</span>
        <div>
          <button
            className="dw-icon"
            aria-label="Delete this note"
            disabled={w.busy}
            onClick={() => {
              if (window.confirm("Delete this note? This cannot be undone."))
                void w.remove("notes", note.id)
            }}
          >
            <Trash2 size={16} />
          </button>
          <button
            className="dw-button small"
            disabled={w.busy || loading || !!error || !dirty}
            onClick={async () => {
              if (
                await w.update("notes", note.id, {
                  title: title.trim() || "Untitled note",
                  content: editor.getJSON(),
                })
              )
                setDirty(false)
            }}
          >
            <Save size={14} />
            {w.busy ? "Saving…" : dirty ? "Save note" : "Saved"}
          </button>
        </div>
      </header>
      {error ? (
        <p role="alert" className="dw-inline-error">
          {error}
        </p>
      ) : (
        <>
          <input
            className="dw-note-title"
            aria-label="Note title"
            value={title}
            maxLength={300}
            disabled={loading}
            onChange={(e) => {
              setTitle(e.target.value)
              setDirty(true)
            }}
          />
          <div className="dw-editor-toolbar">
            <button
              aria-label="Bold"
              aria-pressed={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <Bold size={16} />
            </button>
            <button
              aria-label="Italic"
              aria-pressed={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic size={16} />
            </button>
            <button
              aria-label="Bullet list"
              aria-pressed={editor.isActive("bulletList")}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List size={16} />
            </button>
            <span>
              {loading
                ? "Loading…"
                : dirty
                  ? "Unsaved changes"
                  : "All changes saved"}
            </span>
          </div>
          <EditorContent editor={editor} />
        </>
      )}
    </section>
  )
}
