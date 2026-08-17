"use client"

import { useRef, useState } from "react"
import {
  Download,
  File as FileIcon,
  FileText,
  Image as ImageIcon,
  Presentation,
  Search,
  SearchX,
  Trash2,
  Upload,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StatProgress } from "@/components/shared/stat-progress"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { SectionEyebrow } from "@/features/dashboard/components/section-eyebrow"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import {
  useFiles,
  useUploadFile,
  useDeleteFile,
  downloadFile,
  formatBytes,
  type StorageFile,
} from "@/features/files/hooks/use-files"
import { useSubjects, type Subject } from "@/features/subjects/hooks/use-subjects"
import {
  subjectColorKey,
  SUBJECT_BG,
  type SubjectColorKey,
} from "@/lib/subject-colors"
import { cn } from "@/lib/utils"

/** Icon by file type — the thing a student actually scans for first. */
function iconFor(mimeType: string | null) {
  if (!mimeType) return FileIcon
  if (mimeType.startsWith("image/")) return ImageIcon
  if (mimeType === "application/pdf") return FileText
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint"))
    return Presentation
  return FileIcon
}

type Group = {
  key: string
  label: string
  color: SubjectColorKey | null
  files: StorageFile[]
}

function FileRow({
  file,
  onDownload,
  onDelete,
}: {
  file: StorageFile
  onDownload: () => void
  onDelete: () => void
}) {
  const Icon = iconFor(file.mimeType)
  return (
    <li className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {file.name}
        </p>
        <p className="readout text-xs text-muted-foreground">
          {formatBytes(file.size)} ·{" "}
          {new Date(file.createdAt).toLocaleDateString()}
        </p>
      </div>
      <div className="flex shrink-0 gap-1 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={onDownload}
          aria-label="Download"
        >
          <Download className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label="Delete"
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </li>
  )
}

export default function FilesPage() {
  const { data, isPending, isError, degraded, refetch } = useFiles()
  const { data: subjects } = useSubjects()
  const upload = useUploadFile()
  const del = useDeleteFile()
  const confirm = useConfirm()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [query, setQuery] = useState("")

  const files = data?.files ?? []
  const used = data?.used ?? 0
  const limit = data?.limit ?? 1_073_741_824
  const pct = Math.min(100, Math.round((used / limit) * 100))
  const meterTone: LampTone = pct > 90 ? "danger" : pct > 70 ? "warn" : "safe"

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    for (const file of Array.from(list)) {
      try {
        await upload.mutateAsync(file)
        toast.success(`Uploaded ${file.name}`)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed")
      }
    }
  }

  async function onDelete(file: StorageFile) {
    if (
      !(await confirm({
        title: "Delete file?",
        description: `"${file.name}" will be permanently removed. This can't be undone.`,
        destructive: true,
      }))
    )
      return
    try {
      await del.mutateAsync(file.id)
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  async function onDownload(file: StorageFile) {
    try {
      await downloadFile(file.id)
    } catch {
      toast.error("Couldn't open the file.")
    }
  }

  const subjectsById = new Map<string, Subject>(
    (subjects ?? []).map((s) => [s.id, s])
  )
  const filtered = files.filter((f) =>
    f.name.toLowerCase().includes(query.toLowerCase())
  )

  // Subject is the thing a student actually searches by here — "where's my
  // thermo stuff" — so browsing (no query) groups by it; a live search
  // already narrows the list, a second grouping on top would just add noise.
  const groups: Group[] = query
    ? []
    : (() => {
        const byKey = new Map<string, StorageFile[]>()
        for (const f of filtered) {
          const key = f.subjectId ?? "none"
          if (!byKey.has(key)) byKey.set(key, [])
          byKey.get(key)!.push(f)
        }
        const entries = Array.from(byKey.entries()).map(([key, list]) => {
          if (key === "none")
            return { key, label: "No subject", color: null, files: list }
          const s = subjectsById.get(key)
          return {
            key,
            label: s?.name ?? "Unknown subject",
            color: s ? subjectColorKey(s.color) : null,
            files: list,
          }
        })
        entries.sort((a, b) => {
          if (a.key === "none") return 1
          if (b.key === "none") return -1
          return a.label.localeCompare(b.label)
        })
        return entries
      })()

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Files"
        title="Files"
        accent="in order"
        subtitle="Upload PDFs, slides, and images — organized in one place."
        actions={<StatusLamp tone={meterTone} label={`${pct}% used`} />}
      />

      <Panel
        title="Storage"
        headerRight={
          <span className="readout text-xs text-muted-foreground">
            {formatBytes(used)} / {formatBytes(limit)}
          </span>
        }
      >
        <StatProgress
          value={pct}
          color={
            meterTone === "danger"
              ? "hsl(var(--destructive))"
              : meterTone === "warn"
                ? "hsl(var(--warning))"
                : undefined
          }
          className="h-1.5"
        />
      </Panel>

      <button
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        className={`panel flex flex-col items-center justify-center gap-2 rounded-xl py-12 text-center transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
          dragging ? "border-primary/60" : ""
        }`}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/8 text-primary">
          <Upload className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium text-foreground">
          {upload.isPending ? "Uploading…" : "Click or drag files to upload"}
        </p>
        <p className="text-xs text-muted-foreground">PDFs, images, and docs</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </button>

      {isPending ? (
        <PageSkeleton rows={3} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : files.length === 0 ? (
        <EmptyState
          icon={FileIcon}
          title="Upload your first file"
          description="PDFs, slides, and images — all in one place."
          action={{
            label: "Upload a file",
            onClick: () => inputRef.current?.click(),
          }}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="panel flex items-center gap-2 rounded-xl px-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search files…"
              className="border-none px-0 shadow-none focus-visible:ring-0"
            />
            {query ? (
              <span className="readout shrink-0 text-xs text-muted-foreground">
                {filtered.length}/{files.length}
              </span>
            ) : null}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Nothing matches your search"
              description="Try a different keyword."
              action={{ label: "Clear search", onClick: () => setQuery("") }}
            />
          ) : query ? (
            <Panel
              title="Results"
              headerRight={
                <span className="readout text-xs text-muted-foreground">
                  {filtered.length}
                </span>
              }
              bodyClassName="p-2 pt-3"
            >
              <ul>
                {filtered.map((file) => (
                  <FileRow
                    key={file.id}
                    file={file}
                    onDownload={() => onDownload(file)}
                    onDelete={() => onDelete(file)}
                  />
                ))}
              </ul>
            </Panel>
          ) : (
            <div className="flex flex-col gap-6">
              {groups.map((g) => (
                <div key={g.key} className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 px-1">
                    {g.color ? (
                      <span
                        aria-hidden
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          SUBJECT_BG[g.color]
                        )}
                      />
                    ) : null}
                    <SectionEyebrow>{g.label}</SectionEyebrow>
                    <span className="readout text-[11px] text-muted-foreground/70">
                      {g.files.length}
                    </span>
                  </div>
                  <div className="panel overflow-hidden rounded-xl p-2">
                    <ul>
                      {g.files.map((file) => (
                        <FileRow
                          key={file.id}
                          file={file}
                          onDownload={() => onDownload(file)}
                          onDelete={() => onDelete(file)}
                        />
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
