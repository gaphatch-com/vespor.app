"use client"

import { useRef, useState } from "react"
import { Download, File as FileIcon, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatProgress } from "@/components/shared/stat-progress"
import { EmptyState } from "@/components/shared/empty-state"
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
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Files
        </h1>
        <p className="text-sm text-muted-foreground">
          Upload PDFs, slides, and images — organized in one place.
        </p>
      </div>

      {/* Storage meter */}
      <div>
        <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>Storage</span>
          <span>
            {formatBytes(used)} / {formatBytes(limit)}
          </span>
        </div>
        <StatProgress
          value={pct}
          color={pct > 90 ? "hsl(var(--destructive))" : undefined}
          className="h-1.5"
        />
      </div>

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
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed py-12 text-center transition ${
          dragging ? "border-primary bg-primary/5" : "border-border bg-surface"
        }`}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
          <Upload className="h-5 w-5 text-muted-foreground" />
        </span>
        <p className="text-sm font-medium text-foreground">
          {upload.isPending ? "Uploading…" : "Click or drag files to upload"}
        </p>
        <p className="text-xs text-muted-foreground">PDF, images, docs</p>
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
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : files.length > 0 ? (
        <div className="flex flex-col gap-2">
          {files.map((file) => (
            <div
              key={file.id}
              className="group flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
                <FileIcon className="h-4 w-4 text-muted-foreground" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {file.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(file.size)} ·{" "}
                  {new Date(file.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDownload(file)}
                  aria-label="Download"
                >
                  <Download className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(file)}
                  aria-label="Delete"
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FileIcon}
          title="No files yet"
          description="Upload PDFs, slides, and images to keep them all in one place."
          action={{
            label: "Upload a file",
            onClick: () => inputRef.current?.click(),
          }}
        />
      )}
    </div>
  )
}
