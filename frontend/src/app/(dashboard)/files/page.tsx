"use client"

import { useRef, useState } from "react"
import { Download, File as FileIcon, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatProgress } from "@/components/shared/stat-progress"
import { Panel } from "@/components/control/panel"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  useFiles,
  useUploadFile,
  useDeleteFile,
  downloadFile,
  formatBytes,
  type StorageFile,
} from "@/hooks/use-files"

export default function FilesPage() {
  const { data, isLoading } = useFiles()
  const upload = useUploadFile()
  const del = useDeleteFile()
  const confirm = useConfirm()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const files = data?.files ?? []
  const used = data?.used ?? 0
  const limit = data?.limit ?? 1_073_741_824
  const pct = Math.min(100, Math.round((used / limit) * 100))
  const meterTone: LampTone =
    pct > 90 ? "danger" : pct > 70 ? "warn" : "safe"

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

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">VESPOR // LOCKER</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Files
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Upload PDFs, slides, and images — organized in one place.
          </p>
        </div>
        <StatusLamp tone={meterTone} label={`${pct}% USED`} />
      </div>

      {/* Storage meter */}
      <Panel
        title="STORAGE"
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

      {/* Upload zone */}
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
        className={`panel tick-corners grid-field pressable flex flex-col items-center justify-center gap-2 rounded-md py-12 text-center transition-colors ${
          dragging ? "border-primary/60" : ""
        }`}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Upload className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium text-foreground">
          {upload.isPending ? "Uploading…" : "Click or drag files to upload"}
        </p>
        <p className="label-mono">PDF · IMAGES · DOCS</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </button>

      {/* File list */}
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-md" />
          ))}
        </div>
      ) : files.length > 0 ? (
        <Panel
          title="FILES"
          headerRight={
            <span className="readout text-xs text-muted-foreground">
              {String(files.length).padStart(2, "0")}
            </span>
          }
          bodyClassName="p-0"
        >
          <ul className="divide-y divide-border">
            {files.map((file) => (
              <li
                key={file.id}
                className="group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/40"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
                  <FileIcon className="h-4 w-4 text-muted-foreground" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {file.name}
                  </p>
                  <p className="readout text-[11px] text-muted-foreground">
                    {formatBytes(file.size)} ·{" "}
                    {new Date(file.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDownload(file)}
                    aria-label="Download"
                    className="pressable"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete(file)}
                    aria-label="Delete"
                    className="pressable text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ) : (
        <div className="panel tick-corners grid-field cr-boot flex flex-col items-center gap-3 rounded-md px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <FileIcon className="h-6 w-6" />
          </span>
          <p className="label-mono">NO FILES YET</p>
          <h3 className="font-display text-lg font-bold text-foreground">
            Upload your first file
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            PDFs, slides, and images — all in one place.
          </p>
          <Button
            onClick={() => inputRef.current?.click()}
            className="pressable mt-2"
          >
            <Upload className="h-4 w-4" />
            Upload a file
          </Button>
        </div>
      )}
    </div>
  )
}
