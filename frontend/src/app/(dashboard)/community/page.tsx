"use client"

import { useEffect, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  BookMarked,
  Download,
  Search,
  Upload,
  BadgeCheck,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { PageHeader } from "@/components/layout/page-header"
import { FriendsSection } from "@/features/community/components/friends-section"
import { ForumSection } from "@/features/community/components/forum-section"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatBytes } from "@/features/files/hooks/use-files"
import { useUser } from "@/hooks/use-user"
import { STREAMS, type StreamValue } from "@/components/shared/stream-picker"
import {
  useCommunity,
  useUploadCommunity,
  downloadCommunityFile,
  type CommunityFile,
} from "@/features/community/hooks/use-community"

type University = { id: string; name: string; shortName: string | null }

const STREAM_LABELS: Record<string, string> = Object.fromEntries(
  STREAMS.map((s) => [s.value, s.label])
)

// The streams that actually appear as <select> options (enabled ones). The
// default filter must be one of these, or the controlled select has no matching
// option — so a reserved/disabled stream (e.g. COMMERCE) falls back to "All".
const SELECTABLE_STREAMS = new Set(
  STREAMS.filter((s) => s.enabled).map((s) => s.value)
)

export default function CommunityPage() {
  const [universityId, setUniversityId] = useState("")
  const [search, setSearch] = useState("")
  const [q, setQ] = useState("")
  // null = untouched → default to the user's own stream (All for OTHER/unset,
  // where their content isn't concentrated in one stream).
  const [streamChoice, setStreamChoice] = useState<StreamValue | "" | null>(
    null
  )

  const { data: user } = useUser()
  const profileStream = user?.studentProfile?.stream
  // Default to the user's own stream — but only when it's a selectable option
  // and not OTHER (OTHER/unset users default to All, since their content isn't
  // concentrated in one stream).
  const defaultStream =
    profileStream &&
    profileStream !== "OTHER" &&
    SELECTABLE_STREAMS.has(profileStream)
      ? profileStream
      : ""
  const stream = streamChoice ?? defaultStream

  // Search updates as you type. The form's onSubmit stays so Enter — and the
  // mobile keyboard's Go key — still work.
  useEffect(() => {
    const t = setTimeout(() => setQ(search), 300)
    return () => clearTimeout(t)
  }, [search])

  const { data, isPending, isError, degraded, refetch } = useCommunity({
    universityId: universityId || undefined,
    q: q || undefined,
    stream: stream || undefined,
  })
  // Inline on purpose: adding a hook file would mean touching src/hooks/,
  // which is frozen. The silent [] fallback is fine here because "All
  // universities" is always an option — a failed list degrades to an
  // unfiltered view rather than a broken filter.
  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["universities"],
    queryFn: async () => {
      const res = await fetch("/api/universities")
      return res.ok ? res.json() : []
    },
    staleTime: 5 * 60 * 1000,
  })
  const upload = useUploadCommunity()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [title, setTitle] = useState("")

  const files = data?.files ?? []
  // Entitlement is never inferred from a failed request. The old
  // `data?.canUpload ?? false` turned any 503 into "Uploading is Pro" for a
  // paying Pro user. `null` means "we don't know yet" — and while it is
  // unknown, neither the Share button nor the Pro lamp renders.
  const canUpload: boolean | null =
    isPending || isError || degraded || !data ? null : data.canUpload

  async function onDownload(f: CommunityFile) {
    try {
      await downloadCommunityFile(f.id)
    } catch {
      toast.error("Couldn't open the file.")
    }
  }

  async function submitUpload() {
    if (!pendingFile || !title.trim()) return
    try {
      await upload.mutateAsync({
        file: pendingFile,
        title: title.trim(),
        universityId: universityId || undefined,
      })
      toast.success("Shared with the community")
      setPendingFile(null)
      setTitle("")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed")
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      {/* Titled "Library" per contracts §10.6 — the rename is nav-only, the
          route stays /community. */}
      <PageHeader
        eyebrow="Campus"
        title="The"
        accent="library"
        subtitle="Notes, cheat-sheets, and papers shared by students."
        actions={
          canUpload === null ? null : canUpload ? (
            <Button
              onClick={() => inputRef.current?.click()}
              disabled={upload.isPending}
            >
              {upload.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Share a file
            </Button>
          ) : (
            <StatusLamp tone="warn" label="Uploading is Pro" />
          )
        }
      />
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) {
            setPendingFile(f)
            setTitle(f.name.replace(/\.[^.]+$/, ""))
          }
          e.target.value = ""
        }}
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault()
            setQ(search)
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title…"
            className="pl-9"
          />
        </form>
        <Select
          value={stream || "all"}
          onValueChange={(v) =>
            setStreamChoice(v === "all" ? "" : (v as StreamValue))
          }
        >
          <SelectTrigger className="h-10 w-[150px] bg-surface">
            <SelectValue placeholder="All streams" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All streams</SelectItem>
            {STREAMS.filter((s) => s.enabled).map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={universityId || "all"}
          onValueChange={(v) => setUniversityId(v === "all" ? "" : v)}
        >
          <SelectTrigger className="h-10 w-[180px] bg-surface">
            <SelectValue placeholder="All universities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All universities</SelectItem>
            {universities.map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.shortName || u.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Pending upload composer */}
      {pendingFile ? (
        <Panel title="Share a resource" bodyClassName="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Sharing{" "}
            <span className="font-medium text-foreground">
              {pendingFile.name}
            </span>{" "}
            ({formatBytes(pendingFile.size)})
          </p>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Give it a clear title"
          />
          <div className="flex gap-2">
            <Button
              className="pressable"
              onClick={submitUpload}
              disabled={!title.trim() || upload.isPending}
            >
              {upload.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Share
            </Button>
            <Button
              variant="ghost"
              className="pressable"
              onClick={() => {
                setPendingFile(null)
                setTitle("")
              }}
            >
              Cancel
            </Button>
          </div>
        </Panel>
      ) : null}

      {/* List */}
      <Panel
        title="Library"
        bodyClassName="p-0"
        headerRight={
          files.length > 0 ? (
            <span className="label-mono">{files.length} FILES</span>
          ) : undefined
        }
      >
        {isPending ? (
          <div className="p-4">
            <PageSkeleton rows={3} />
          </div>
        ) : isError || degraded ? (
          <div className="p-4">
            <ErrorCard
              onRetry={() => void refetch()}
              title="Couldn't load the library"
            />
          </div>
        ) : files.length > 0 ? (
          <ul className="divide-y divide-border">
            {files.map((f) => (
              <li
                key={f.id}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <BookMarked className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-medium text-foreground">
                    {f.title}
                    {f.verified ? (
                      <BadgeCheck className="h-4 w-4 shrink-0 text-tertiary" />
                    ) : null}
                    {f.stream ? (
                      <Badge
                        variant="secondary"
                        className="shrink-0 px-1.5 py-0 text-[10px]"
                      >
                        {STREAM_LABELS[f.stream] ?? f.stream}
                      </Badge>
                    ) : null}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                    {f.uploader}
                    {f.university ? ` · ${f.university}` : ""} ·{" "}
                    {formatBytes(f.size)} · {f.downloads} downloads
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="pressable"
                  onClick={() => onDownload(f)}
                  aria-label="Download"
                >
                  <Download className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            variant="row"
            icon={BookMarked}
            title="Nothing here yet"
            description={
              // Only a KNOWN false earns the Pro sentence — an unknown
              // entitlement must not be reported as a restriction.
              canUpload === false
                ? "Be the first to share notes with your campus. Uploading is a Student Pro feature."
                : "Be the first to share notes with your campus."
            }
            action={
              canUpload
                ? {
                    label: "Share a file",
                    onClick: () => inputRef.current?.click(),
                  }
                : undefined
            }
          />
        )}
      </Panel>

      {/* The library is what this page is titled after — Forum and Friends
          are satellites `lib/nav.ts` routes through this destination, not the
          reason a student opened it. Named below the library rather than
          above it, so the shelf is the first thing anyone actually sees. */}
      <div className="flex flex-col gap-3 pt-2">
        <p className="label-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          Also on campus
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <ForumSection />
          <FriendsSection />
        </div>
      </div>
    </div>
  )
}
