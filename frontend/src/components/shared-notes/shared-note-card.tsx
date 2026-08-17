"use client"

import Link from "next/link"
import type { SharedNoteSummary } from "@/features/notes/hooks/use-shared-notes"

/**
 * One shared note. A Link, not a button-with-router.push: middle-click and
 * cmd-click work, and the focus ring comes from the anchor rather than being
 * re-invented.
 */
export function SharedNoteCard({ note }: { note: SharedNoteSummary }) {
  return (
    <Link
      href={`/shared-notes/${note.noteId}`}
      className="panel flex flex-col gap-2 rounded-xl p-4 text-left transition-colors duration-150 hover:border-primary/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <h3 className="truncate font-display text-sm font-semibold text-foreground">
        {note.title}
      </h3>
      <p className="text-xs text-muted-foreground">
        {note.ownerName} · {note.sharedVia}
      </p>
      {note.tags.length > 0 ? (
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
      ) : null}
      <span className="readout text-xs text-muted-foreground">
        Updated {new Date(note.updatedAt).toLocaleDateString()}
      </span>
    </Link>
  )
}
