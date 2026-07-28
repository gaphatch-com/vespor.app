"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export const LIBRARY_ITEM_STATUSES = [
  "WISHLIST",
  "BORROWED",
  "RETURNED",
  "LOST",
] as const
export type LibraryItemStatus = (typeof LIBRARY_ITEM_STATUSES)[number]

export type LibraryItem = {
  id: string
  title: string
  author: string | null
  library: string | null
  status: LibraryItemStatus
  borrowedDate: string | null
  dueDate: string | null
  returnedDate: string | null
  renewalCount: number
  fineRatePerDay: number | null
  notes: string | null
  order: number
  createdAt: string
  updatedAt: string
}

export type LibraryItemInput = {
  title: string
  author?: string
  library?: string
  status?: LibraryItemStatus
  borrowedDate?: string
  dueDate?: string
  fineRatePerDay?: number
  notes?: string
}

async function fetchLibraryItems(): Promise<LibraryItem[]> {
  const res = await fetch("/api/library-items")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load library items")
  return res.json()
}

export function useLibraryItems() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["library-items", user?.id],
    queryFn: fetchLibraryItems,
    staleTime: 30 * 1000,
  })
}

export function useCreateLibraryItem() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: LibraryItemInput) => {
      const res = await fetch("/api/library-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to add book")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["library-items", user?.id] }),
  })
}

export type LibraryItemUpdateInput = Partial<{
  title: string
  author: string | null
  library: string | null
  status: LibraryItemStatus
  borrowedDate: string | null
  dueDate: string | null
  returnedDate: string | null
  renewalCount: number
  fineRatePerDay: number | null
  notes: string | null
}> & { id: string }

export function useUpdateLibraryItem() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({ id, ...input }: LibraryItemUpdateInput) => {
      const res = await fetch(`/api/library-items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to update book")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["library-items", user?.id] }),
  })
}

export function useDeleteLibraryItem() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/library-items/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete book")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["library-items", user?.id] }),
  })
}
