"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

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

async function fetchFiles(): Promise<FilesData> {
  const res = await fetch("/api/files")
  if (res.status === 401 || res.status === 404 || res.status === 503) {
    return { files: [], used: 0, limit: 1_073_741_824 }
  }
  if (!res.ok) throw new Error("Failed to load files")
  return res.json()
}

export function useFiles() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["files", user?.id],
    queryFn: fetchFiles,
    staleTime: 30 * 1000,
  })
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
