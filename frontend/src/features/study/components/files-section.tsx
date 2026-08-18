"use client"

import { useRouter } from "next/navigation"
import { File as FileIcon, FolderOpen } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { formatBytes, useFiles } from "@/features/files/hooks/use-files"

export function FilesSection() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useFiles()

  const files = data?.files ?? []
  const used = data?.used ?? 0
  const limit = data?.limit ?? 1_073_741_824
  const pct = Math.min(100, Math.round((used / limit) * 100))
  const recent = [...files]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3)

  return (
    <HubSection
      title="Files"
      href="/files"
      linkLabel="All files"
      className="md:col-span-2"
      headerRight={
        data ? (
          <span className="readout text-xs text-muted-foreground">
            {formatBytes(used)} / {formatBytes(limit)}
          </span>
        ) : undefined
      }
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : files.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No files yet"
          description="PDFs, slides, and images live here, counted against 1 GB free."
          action={{
            label: "Upload a file",
            onClick: () => router.push("/files"),
          }}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Storage used"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${pct}%` }}
            />
          </div>
          <ul className="flex flex-col gap-1">
            {recent.map((f) => (
              <li
                key={f.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2"
              >
                <FileIcon
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {f.name}
                </span>
                <span className="readout shrink-0 text-xs text-muted-foreground">
                  {formatBytes(f.size)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </HubSection>
  )
}
