"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FileText, Pin, Plus, Search, SearchX } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import { Input } from "@/components/ui/input"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useNotes, useCreateNote } from "@/hooks/use-notes"

export default function NotesPage() {
  const router = useRouter()
  const { data: notes, isPending, isError, degraded, refetch } = useNotes()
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
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Notes"
        title="Notes"
        accent="that stick"
        subtitle="Rich notes, auto-saved as you type."
        actions={
          <Button onClick={onNew} disabled={create.isPending} size="sm">
            <Plus className="h-4 w-4" />
            New note
          </Button>
        }
      />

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

      {isPending ? (
        <PageSkeleton />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : all.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Create your first note"
          description="Start building your academic second brain."
          action={{ label: "New note", onClick: () => void onNew() }}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Nothing matches your search"
          description="Try a different keyword."
          action={{ label: "Clear search", onClick: () => setQuery("") }}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((note) => (
            <button
              key={note.id}
              onClick={() => router.push(`/notes/${note.id}`)}
              className="panel flex flex-col gap-2 rounded-xl p-4 text-left transition-all duration-150 hover:-translate-y-px hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0"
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
      )}
    </div>
  )
}
