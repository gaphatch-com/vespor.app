"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Pin, Share2, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { NoteEditor } from "@/features/notes/components/note-editor"
import { ShareNoteDialog } from "@/features/notes/components/share-note-dialog"
import { StatusLamp } from "@/components/control/status-lamp"
import { ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { useNote, useUpdateNote, useDeleteNote } from "@/features/notes/hooks/use-notes"

export default function NoteEditorPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const router = useRouter()
  const { data: note, isPending, isError, degraded, refetch } = useNote(id)
  const update = useUpdateNote()
  const del = useDeleteNote()
  const confirm = useConfirm()

  const [title, setTitle] = useState("")
  const [tags, setTags] = useState("")
  const [pinned, setPinned] = useState(false)
  const [saved, setSaved] = useState(true)
  const [shareOpen, setShareOpen] = useState(false)

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loaded = useRef(false)

  useEffect(() => {
    if (note && !loaded.current) {
      setTitle(note.title)
      setTags(note.tags.join(", "))
      setPinned(note.pinned)
      loaded.current = true
    }
  }, [note])

  function scheduleSave(patch: Record<string, unknown>) {
    setSaved(false)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      try {
        await update.mutateAsync({ id, ...patch })
        setSaved(true)
      } catch {
        toast.error("Couldn't save changes")
      }
    }, 700)
  }

  function onTitleChange(value: string) {
    setTitle(value)
    scheduleSave({ title: value || "Untitled note" })
  }

  function onTagsChange(value: string) {
    setTags(value)
    const parsed = value
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean)
    scheduleSave({ tags: parsed })
  }

  async function togglePin() {
    const next = !pinned
    setPinned(next)
    try {
      await update.mutateAsync({ id, pinned: next })
    } catch {
      setPinned(!next)
    }
  }

  async function onDelete() {
    if (
      !(await confirm({
        title: "Delete note?",
        description: "This can't be undone.",
        destructive: true,
      }))
    )
      return
    try {
      await del.mutateAsync(id)
      toast.success("Note deleted")
      router.push("/notes")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  if (isPending) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }

  // Post-sweep, a 404'd note arrives as {data: null, degraded: true}, so
  // "not found" and "service down" are one merged surface here — both are
  // "we couldn't load it", and both want a retry.
  if (isError || degraded || !note) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => router.push("/notes")}
        >
          <ArrowLeft className="h-4 w-4" /> Notes
        </Button>
        <ErrorCard
          title="Couldn't load this note"
          body="It may have been deleted, or the service is unavailable."
          onRetry={() => void refetch()}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => router.push("/notes")}>
          <ArrowLeft className="h-4 w-4" /> Notes
        </Button>
        <div className="flex items-center gap-3">
          <StatusLamp
            tone={saved ? "safe" : "warn"}
            label={saved ? "Saved" : "Saving…"}
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={togglePin}
            aria-label="Pin note"
            className={pinned ? "text-primary" : "text-muted-foreground"}
          >
            <Pin className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShareOpen(true)}
            className="text-muted-foreground"
          >
            <Share2 className="h-4 w-4" />
            Share
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label="Delete note"
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <Input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Note title"
          className="border-none px-0 font-display text-2xl font-semibold tracking-tight shadow-none focus-visible:ring-0"
        />
      </div>

      <Input
        value={tags}
        onChange={(e) => onTagsChange(e.target.value)}
        placeholder="Tags (comma-separated)"
        className="h-8 border-none px-0 text-sm text-muted-foreground shadow-none focus-visible:ring-0"
      />

      <NoteEditor
        content={note.content}
        onChange={(json) => scheduleSave({ content: json })}
      />

      <ShareNoteDialog open={shareOpen} onOpenChange={setShareOpen} noteId={id} />
    </div>
  )
}
