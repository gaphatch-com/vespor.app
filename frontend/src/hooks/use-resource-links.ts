"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type ResourceLink = {
  id: string
  title: string
  url: string
  order: number
}

async function fetchResourceLinks(subjectId: string): Promise<ResourceLink[]> {
  const res = await fetch(`/api/resource-links?subjectId=${subjectId}`)
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load resource links")
  return res.json()
}

export function useResourceLinks(subjectId: string | null) {
  const { user } = useUser()

  return useQuery({
    queryKey: ["resource-links", user?.id, subjectId],
    queryFn: () => fetchResourceLinks(subjectId as string),
    enabled: Boolean(subjectId),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })
}

export function useCreateResourceLink(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: { title: string; url: string }) => {
      const res = await fetch("/api/resource-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, ...input }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to add link")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["resource-links", user?.id, subjectId] }),
  })
}

export function useDeleteResourceLink(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/resource-links/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete link")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["resource-links", user?.id, subjectId] }),
  })
}
