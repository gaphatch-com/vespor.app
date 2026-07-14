"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import type { StreamValue } from "@/components/shared/stream-picker"

export type CommunityFile = {
  id: string
  title: string
  description: string | null
  size: number
  mimeType: string | null
  verified: boolean
  downloads: number
  stream: StreamValue | null
  createdAt: string
  uploader: string
  university: string | null
  mine: boolean
}

export type CommunityData = { files: CommunityFile[]; canUpload: boolean }

async function fetchCommunity(params: {
  universityId?: string
  q?: string
  stream?: StreamValue
}): Promise<CommunityData> {
  const qs = new URLSearchParams()
  if (params.universityId) qs.set("universityId", params.universityId)
  if (params.q) qs.set("q", params.q)
  if (params.stream) qs.set("stream", params.stream)
  const res = await fetch(`/api/community?${qs.toString()}`)
  if (res.status === 401 || res.status === 404 || res.status === 503) {
    return { files: [], canUpload: false }
  }
  if (!res.ok) throw new Error("Failed to load community files")
  return res.json()
}

export function useCommunity(params: {
  universityId?: string
  q?: string
  stream?: StreamValue
}) {
  const { user } = useUser()

  return useQuery({
    queryKey: [
      "community",
      user?.id,
      params.universityId ?? "",
      params.q ?? "",
      params.stream ?? "",
    ],
    queryFn: () => fetchCommunity(params),
    staleTime: 30 * 1000,
  })
}

export function useUploadCommunity() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: {
      file: File
      title: string
      description?: string
      universityId?: string
    }) => {
      const form = new FormData()
      form.append("file", input.file)
      form.append("title", input.title)
      if (input.description) form.append("description", input.description)
      if (input.universityId) form.append("universityId", input.universityId)
      const res = await fetch("/api/community", { method: "POST", body: form })
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(j.error || "Upload failed")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["community", user?.id] }),
  })
}

export async function downloadCommunityFile(id: string) {
  const res = await fetch(`/api/community/${id}/download`)
  if (!res.ok) throw new Error("Could not get link")
  const { url } = (await res.json()) as { url: string }
  window.open(url, "_blank", "noopener")
}
