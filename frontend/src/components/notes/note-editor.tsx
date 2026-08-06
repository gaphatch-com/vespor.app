"use client"

import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import TaskItem from "@tiptap/extension-task-item"
import TaskList from "@tiptap/extension-task-list"
import {
  Bold,
  CheckSquare,
  Heading2,
  Italic,
  List,
  ListOrdered,
} from "lucide-react"
import { Button } from "@/components/ui/button"

export function NoteEditor({
  content,
  onChange,
  editable = true,
}: {
  content: unknown
  onChange?: (json: unknown) => void
  /** false renders a read-only viewer with no toolbar — used for notes
   * shared with the current user, where they can look but not touch. */
  editable?: boolean
}) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    content: (content as object) ?? { type: "doc", content: [] },
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange?.(editor.getJSON()),
  })

  if (!editor) return null

  const btn = (active: boolean) =>
    `pressable h-8 w-8 ${active ? "bg-primary/15 text-primary" : "text-muted-foreground"}`

  if (!editable) {
    return (
      <div className="panel overflow-hidden rounded-xl">
        <EditorContent
          editor={editor}
          className="note-editor-content p-4 text-sm [&_.ProseMirror]:min-h-[200px] [&_.ProseMirror]:outline-hidden [&_.ProseMirror_h1]:mb-2 [&_.ProseMirror_h1]:mt-3 [&_.ProseMirror_h1]:font-display [&_.ProseMirror_h1]:text-2xl [&_.ProseMirror_h1]:font-bold [&_.ProseMirror_h2]:mb-2 [&_.ProseMirror_h2]:mt-3 [&_.ProseMirror_h2]:font-display [&_.ProseMirror_h2]:text-xl [&_.ProseMirror_h2]:font-bold [&_.ProseMirror_ul]:my-1 [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pl-5 [&_.ProseMirror_ol]:my-1 [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_ol]:pl-5 [&_.ProseMirror_p]:my-1.5 [&_.ProseMirror_strong]:font-semibold"
        />
      </div>
    )
  }

  return (
    <div className="panel overflow-hidden rounded-xl">
      <div className="flex flex-wrap items-center gap-1 border-b border-border p-2">
        <span className="label-mono mr-2 hidden sm:inline">Format</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={btn(editor.isActive("bold"))}
          onClick={() => editor.chain().focus().toggleBold().run()}
          aria-label="Bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={btn(editor.isActive("italic"))}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          aria-label="Italic"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={btn(editor.isActive("heading", { level: 2 }))}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          aria-label="Heading"
        >
          <Heading2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={btn(editor.isActive("bulletList"))}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          aria-label="Bullet list"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={btn(editor.isActive("orderedList"))}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          aria-label="Numbered list"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={btn(editor.isActive("taskList"))}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          aria-label="Checklist"
        >
          <CheckSquare className="h-4 w-4" />
        </Button>
      </div>

      <EditorContent
        editor={editor}
        className="note-editor-content p-4 text-sm [&_.ProseMirror]:min-h-[320px] [&_.ProseMirror]:outline-hidden [&_.ProseMirror_h1]:mb-2 [&_.ProseMirror_h1]:mt-3 [&_.ProseMirror_h1]:font-display [&_.ProseMirror_h1]:text-2xl [&_.ProseMirror_h1]:font-bold [&_.ProseMirror_h2]:mb-2 [&_.ProseMirror_h2]:mt-3 [&_.ProseMirror_h2]:font-display [&_.ProseMirror_h2]:text-xl [&_.ProseMirror_h2]:font-bold [&_.ProseMirror_ul]:my-1 [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pl-5 [&_.ProseMirror_ol]:my-1 [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_ol]:pl-5 [&_.ProseMirror_p]:my-1.5 [&_.ProseMirror_strong]:font-semibold"
      />
    </div>
  )
}
