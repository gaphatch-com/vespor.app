"use client"

import { useState } from "react"
import { ExternalLink, Link2, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  useResourceLinks,
  useCreateResourceLink,
  useDeleteResourceLink,
  type ResourceLink,
} from "@/features/files/hooks/use-resource-links"

function hostnameOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}

function LinkRow({
  link,
  onDelete,
}: {
  link: ResourceLink
  onDelete: () => void
}) {
  return (
    <div className="panel tick-corners group flex items-center gap-3 rounded-md p-3">
      <Link2 className="h-3.5 w-3.5 shrink-0 text-primary" />
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-w-0 flex-1 items-center gap-2 text-sm text-foreground hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1 truncate">{link.title}</span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {hostnameOf(link.url)}
        </span>
        <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
      </a>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete link"
        className="shrink-0 rounded p-1 text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

/**
 * Per-subject curated resource links (lecture recordings, reference docs,
 * external sites). Fetches its own data; embed with just a `subjectId`.
 */
export function ResourceLinksSection({ subjectId }: { subjectId: string }) {
  const { data: links, isLoading, isError, degraded, refetch } =
    useResourceLinks(subjectId)
  const create = useCreateResourceLink(subjectId)
  const del = useDeleteResourceLink(subjectId)
  const confirm = useConfirm()

  const [title, setTitle] = useState("")
  const [url, setUrl] = useState("")

  async function addLink() {
    if (!title.trim() || !url.trim()) {
      toast.error("Add a title and a URL")
      return
    }
    try {
      await create.mutateAsync({ title: title.trim(), url: url.trim() })
      setTitle("")
      setUrl("")
      toast.success("Link added")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add link")
    }
  }

  async function removeLink(link: ResourceLink) {
    const ok = await confirm({
      title: "Delete this link?",
      description: `"${link.title}" will be removed from this subject.`,
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(link.id)
      toast.success("Link deleted")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
    )
  }

  const list = links ?? []

  // A failed load is not an empty shelf. Without this the student reads
  // "No resource links yet" and may re-add links they already have.
  if (isError || degraded) {
    return (
      <ErrorCard
        onRetry={() => void refetch()}
        title="Couldn't load resource links"
        body="Your links are safe — this is a problem on our side."
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <Link2 className="h-6 w-6 text-muted-foreground/60" />
          <p className="label-mono">No resource links yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Keep lecture recordings, reference docs, and other links for this
            subject in one place.
          </p>
        </div>
      ) : (
        list.map((link) => (
          <LinkRow
            key={link.id}
            link={link}
            onDelete={() => removeLink(link)}
          />
        ))
      )}

      <div className="panel tick-corners flex flex-col gap-3 rounded-md p-4">
        <p className="label-mono">Add a link</p>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title, e.g. Week 3 lecture recording"
        />
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          type="url"
        />
        <Button
          type="button"
          variant="secondary"
          className="pressable self-start"
          disabled={create.isPending || !title.trim() || !url.trim()}
          onClick={addLink}
        >
          <Plus className="h-4 w-4" />
          Add link
        </Button>
      </div>
    </div>
  )
}
