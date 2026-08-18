"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FileText, Pin, Plus, Search, SearchX } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import { Input } from "@/components/ui/input"
import { SectionEyebrow } from "@/features/dashboard/components/section-eyebrow"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useNotes, useCreateNote, type NoteSummary } from "@/features/notes/hooks/use-notes"
import { useSubjects, type Subject } from "@/features/subjects/hooks/use-subjects"
import { subjectColorKey, SUBJECT_BG, SUBJECT_TEXT } from "@/lib/subject-colors"
import { cn } from "@/lib/utils"

/**
 * Recency bucket for grouping — presentation-only, scoped to this page (not
 * lib/) since it's just how notes are sorted into "Today / This week /
 * Earlier" on screen, not a fact recorded anywhere else.
 */
function recencyBucket(updatedAt: string): "today" | "week" | "earlier" {
  const startOfDay = (d: Date) => {
    const c = new Date(d)
    c.setHours(0, 0, 0, 0)
    return c
  }
  const diffDays = Math.round(
    (startOfDay(new Date()).getTime() -
      startOfDay(new Date(updatedAt)).getTime()) /
      86_400_000
  )
  if (diffDays <= 0) return "today"
  if (diffDays <= 7) return "week"
  return "earlier"
}

function NoteCard({
  note,
  subject,
  onOpen,
}: {
  note: NoteSummary
  subject: Subject | undefined
  onOpen: () => void
}) {
  const colorKey = subject ? subjectColorKey(subject.color) : null
  const visibleTags = note.tags.slice(0, 3)
  const overflow = note.tags.length - visibleTags.length

  return (
    <button
      onClick={onOpen}
      className="panel group flex gap-3 rounded-xl p-4 text-left transition-all duration-150 hover:-translate-y-px hover:border-primary/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0"
    >
      <span
        aria-hidden
        className={cn(
          "w-1 shrink-0 self-stretch rounded-full",
          colorKey ? SUBJECT_BG[colorKey] : "bg-border"
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-display text-sm font-semibold text-foreground">
            {note.title}
          </h3>
          {note.pinned ? (
            <Pin className="h-4 w-4 shrink-0 text-primary" />
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {subject && colorKey ? (
            <span
              className={cn(
                "readout text-[11px] font-semibold",
                SUBJECT_TEXT[colorKey]
              )}
            >
              {subject.name}
            </span>
          ) : null}
          {visibleTags.map((t) => (
            <span
              key={t}
              className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            >
              #{t}
            </span>
          ))}
          {overflow > 0 ? (
            <span className="text-xs text-muted-foreground">+{overflow}</span>
          ) : null}
        </div>
        <span className="readout text-xs text-muted-foreground">
          {new Date(note.updatedAt).toLocaleDateString()}
        </span>
      </div>
    </button>
  )
}

function NoteGrid({
  notes,
  subjectsById,
  onOpen,
}: {
  notes: NoteSummary[]
  subjectsById: Map<string, Subject>
  onOpen: (id: string) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {notes.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          subject={
            note.subjectId ? subjectsById.get(note.subjectId) : undefined
          }
          onOpen={() => onOpen(note.id)}
        />
      ))}
    </div>
  )
}

export default function NotesPage() {
  const router = useRouter()
  const { data: notes, isPending, isError, degraded, refetch } = useNotes()
  const { data: subjects } = useSubjects()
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

  const subjectsById = new Map((subjects ?? []).map((s) => [s.id, s]))
  const all = notes ?? []
  const filtered = all.filter((n) =>
    n.title.toLowerCase().includes(query.toLowerCase())
  )
  const openNote = (id: string) => router.push(`/notes/${id}`)

  // Grouping only helps when browsing, not searching — a search result set
  // is already the scan-narrowing device, a second grouping on top of it
  // would just be noise.
  const pinned = query ? [] : filtered.filter((n) => n.pinned)
  const unpinned = query ? filtered : filtered.filter((n) => !n.pinned)
  const groups = query
    ? []
    : (
        [
          { label: "Today", key: "today" as const },
          { label: "This week", key: "week" as const },
          { label: "Earlier", key: "earlier" as const },
        ] satisfies { label: string; key: "today" | "week" | "earlier" }[]
      )
        .map((g) => ({
          label: g.label,
          notes: unpinned.filter((n) => recencyBucket(n.updatedAt) === g.key),
        }))
        .filter((g) => g.notes.length > 0)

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
      ) : query ? (
        <NoteGrid
          notes={filtered}
          subjectsById={subjectsById}
          onOpen={openNote}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {pinned.length > 0 ? (
            <div className="flex flex-col gap-3">
              <SectionEyebrow>Pinned</SectionEyebrow>
              <NoteGrid
                notes={pinned}
                subjectsById={subjectsById}
                onOpen={openNote}
              />
            </div>
          ) : null}
          {groups.map((g) => (
            <div key={g.label} className="flex flex-col gap-3">
              <SectionEyebrow>{g.label}</SectionEyebrow>
              <NoteGrid
                notes={g.notes}
                subjectsById={subjectsById}
                onOpen={openNote}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
