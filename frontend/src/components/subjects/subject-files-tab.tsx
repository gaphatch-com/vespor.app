"use client"

import { useRef } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { Download, File as FileIcon, FolderOpen, Upload } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { downloadFile, formatBytes, useFiles } from "@/hooks/use-files"

/**
 * Upload scoped to this subject. `useUploadFile` (frozen, contracts §10.8)
 * never sends subjectId, so this mutation lives here — same endpoint, same
 * query-key invalidation, plus the optional `subjectId` form field the API
 * already accepts (app/api/files/route.ts:83-86).
 */
function useUploadSubjectFile(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData()
      form.append("file", file)
      form.append("subjectId", subjectId)
      const res = await fetch("/api/files", { method: "POST", body: form })
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(j.error || "Upload failed")
      }
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["files", user?.id] }),
  })
}

export function SubjectFilesTab({ subjectId }: { subjectId: string }) {
  const { data, isPending, isError, degraded, refetch } = useFiles()
  const upload = useUploadSubjectFile(subjectId)
  const inputRef = useRef<HTMLInputElement>(null)

  async function onPick(fileList: FileList | null) {
    const file = fileList?.[0]
    if (!file) return
    try {
      await upload.mutateAsync(file)
      toast.success("File uploaded")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed")
    } finally {
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  if (isPending) return <PageSkeleton rows={2} />
  if (isError || degraded) {
    return <ErrorCard onRetry={() => void refetch()} />
  }

  const list = (data?.files ?? []).filter((f) => f.subjectId === subjectId)

  const picker = (
    <input
      ref={inputRef}
      type="file"
      className="sr-only"
      aria-label="Upload a file to this subject"
      onChange={(e) => void onPick(e.target.files)}
    />
  )

  if (list.length === 0) {
    return (
      <>
        {picker}
        <EmptyState
          icon={FolderOpen}
          title="No files for this subject"
          description="Uploads land here filed under this subject automatically."
          action={{
            label: upload.isPending ? "Uploading…" : "Upload a file",
            onClick: () => inputRef.current?.click(),
          }}
        />
      </>
    )
  }

  return (
    <Panel
      title="Files"
      headerRight={
        <Button
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={upload.isPending}
        >
          <Upload className="h-4 w-4" />
          {upload.isPending ? "Uploading…" : "Upload"}
        </Button>
      }
      bodyClassName="p-2 pt-3"
    >
      {picker}
      <ul>
        {list.map((f) => (
          <li
            key={f.id}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground"
          >
            <FileIcon className="h-3.5 w-3.5 shrink-0 text-tertiary" />
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
            <span className="readout shrink-0 text-xs text-muted-foreground">
              {formatBytes(f.size)}
            </span>
            <button
              type="button"
              onClick={() =>
                void downloadFile(f.id).catch(() =>
                  toast.error("Could not get link")
                )
              }
              aria-label={`Download ${f.name}`}
              className="shrink-0 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Download className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
