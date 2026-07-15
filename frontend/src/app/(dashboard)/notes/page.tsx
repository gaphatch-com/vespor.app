"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FileText, Pin, Plus, Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useNotes, useCreateNote } from "@/hooks/use-notes"

export default function NotesPage() {
  const router = useRouter()
  const { data: notes, isLoading } = useNotes()
  const create = useCreateNote()
  const [query, setQuery] = useState("")

  async function onNew() {
    try {
      const note = await create.mutateAsync({})
      router.push(`/notes/${note.id}`)
    } catch {
      toast.error("Couldn't create note. Try again.")
    }
  }

  const all = notes ?? []
  const filtered = all.filter((n) =>
    n.title.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="cr-boot mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Notes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Rich notes, auto-saved as you type.
          </p>
        </div>
        <Button onClick={onNew} disabled={create.isPending} size="sm">
          <Plus className="h-4 w-4" />
          New note
        </Button>
      </div>

      <div className="panel flex items-center gap-2 rounded-xl px-3">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes…"
          className="border-none px-0 shadow-none focus-visible:ring-0"
        />
        {query ? (
          <span className="readout shrink-0 text-xs text-muted-foreground">
            {filtered.length}/{all.length}
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((note) => (
            <button
              key={note.id}
              onClick={() => router.push(`/notes/${note.id}`)}
              className="panel flex flex-col gap-2 rounded-xl p-4 text-left transition-all duration-150 hover:-translate-y-px hover:border-primary/30"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="truncate font-display text-sm font-semibold text-foreground">
                  {note.title}
                </h3>
                {note.pinned ? (
                  <Pin className="h-4 w-4 shrink-0 text-primary" />
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1">
                {note.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                  >
                    #{t}
                  </span>
                ))}
              </div>
              <span className="readout text-xs text-muted-foreground">
                {new Date(note.updatedAt).toLocaleDateString()}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="panel flex flex-col items-center gap-3 rounded-xl px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/[0.08] text-primary">
            <FileText className="h-6 w-6" />
          </span>
          <h3 className="font-display text-lg font-semibold text-foreground">
            {query ? "Nothing matches your search" : "Create your first note"}
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            {query
              ? "Try a different keyword."
              : "Start building your academic second brain."}
          </p>
          {!query ? (
            <Button onClick={onNew} className="mt-2">
              <Plus className="h-4 w-4" />
              New note
            </Button>
          ) : null}
        </div>
      )}
    </div>
  )
}
