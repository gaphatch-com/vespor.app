"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FileText, Pin, Plus, Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusLamp } from "@/components/control/status-lamp"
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
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">VESPOR // NOTEBOOK</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Notes
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Rich notes, auto-saved as you type.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <StatusLamp
            tone={all.length > 0 ? "live" : "idle"}
            label={notes ? `${all.length} LOGGED` : "LOADING"}
            pulse={all.length > 0}
          />
          <Button onClick={onNew} disabled={create.isPending} className="pressable">
            <Plus className="h-4 w-4" />
            New note
          </Button>
        </div>
      </div>

      <div className="panel tick-corners flex items-center gap-2 rounded-md px-3">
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
            <Skeleton key={i} className="h-32 w-full rounded-md" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((note, i) => (
            <button
              key={note.id}
              onClick={() => router.push(`/notes/${note.id}`)}
              style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}
              className="panel tick-corners pressable cr-boot flex flex-col gap-2 rounded-md p-4 text-left transition-colors hover:border-primary/50"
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
                  <span key={t} className="label-mono rounded border border-border px-1.5 py-0.5">
                    #{t}
                  </span>
                ))}
              </div>
              <span className="readout text-[11px] text-muted-foreground">
                {new Date(note.updatedAt).toLocaleDateString()}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="panel tick-corners grid-field cr-boot flex flex-col items-center gap-3 rounded-md px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <FileText className="h-6 w-6" />
          </span>
          <p className="label-mono">
            {query ? "NO MATCHES" : "NO NOTES LOGGED"}
          </p>
          <h3 className="font-display text-lg font-bold text-foreground">
            {query ? "Nothing matches your search" : "Create your first note"}
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            {query
              ? "Try a different keyword."
              : "Start building your academic second brain."}
          </p>
          {!query ? (
            <Button onClick={onNew} className="pressable mt-2">
              <Plus className="h-4 w-4" />
              New note
            </Button>
          ) : null}
        </div>
      )}
    </div>
  )
}
