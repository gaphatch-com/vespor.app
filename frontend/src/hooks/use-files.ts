"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable } from "@/lib/degraded"

export type StorageFile = {
  id: string
  subjectId: string | null
  name: string
  bucketPath: string
  size: number
  mimeType: string | null
  createdAt: string
}

export type FilesData = { files: StorageFile[]; used: number; limit: number }

async function fetchFiles() {
  return fetchDegradable<FilesData>("/api/files", {
    files: [],
    used: 0,
    limit: 1_073_741_824,
  })
}

export function useFiles() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["files", user?.id],
    queryFn: fetchFiles,
    staleTime: 30 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useUploadFile() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData()
      form.append("file", file)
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

export function useDeleteFile() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/files/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Delete failed")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["files", user?.id] }),
  })
}

export async function downloadFile(id: string) {
  const res = await fetch(`/api/files/${id}/download`)
  if (!res.ok) throw new Error("Could not get link")
  const { url } = (await res.json()) as { url: string }
  window.open(url, "_blank", "noopener")
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}
