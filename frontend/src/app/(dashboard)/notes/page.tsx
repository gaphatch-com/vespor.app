"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FileText, Pin, Plus, Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { NotchCard } from "@/components/ui/notch-card"
import { EmptyState } from "@/components/shared/empty-state"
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

  const filtered = (notes ?? []).filter((n) =>
    n.title.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
            Notes
          </h1>
          <p className="text-sm text-muted-foreground">
            Rich notes, auto-saved as you type.
          </p>
        </div>
        <Button onClick={onNew} disabled={create.isPending}>
          <Plus className="h-4 w-4" />
          New note
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes…"
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((note) => (
            <NotchCard
              key={note.id}
              size="sm"
              className="overflow-hidden p-0 transition hover:border-primary/40"
            >
              <button
                onClick={() => router.push(`/notes/${note.id}`)}
                className="flex w-full flex-col gap-2 p-4 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate font-display font-bold text-foreground">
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
                      className="rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(note.updatedAt).toLocaleDateString()}
                </span>
              </button>
            </NotchCard>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FileText}
          title={query ? "No matches" : "No notes yet"}
          description={
            query
              ? "No notes match your search. Try a different keyword."
              : "Create your first note to start building your academic second brain."
          }
          action={query ? undefined : { label: "New note", onClick: onNew }}
        />
      )}
    </div>
  )
}
