"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable } from "@/lib/degraded"

export const APPLICATION_STAGES = [
  "WISHLIST",
  "APPLIED",
  "OA",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
] as const
export type ApplicationStage = (typeof APPLICATION_STAGES)[number]

export type InternshipApplication = {
  id: string
  company: string
  role: string
  stage: ApplicationStage
  appliedDate: string | null
  deadline: string | null
  location: string | null
  jobUrl: string | null
  notes: string | null
  order: number
  createdAt: string
  updatedAt: string
}

export type ApplicationInput = {
  company: string
  role: string
  stage?: ApplicationStage
  appliedDate?: string
  deadline?: string
  location?: string
  jobUrl?: string
  notes?: string
}

async function fetchApplications() {
  return fetchDegradable<InternshipApplication[]>(
    "/api/internship-applications",
    []
  )
}

export function useInternshipApplications() {
  const { user } = useUser()
  const query = useQuery({
    queryKey: ["internship-applications", user?.id],
    queryFn: fetchApplications,
    staleTime: 30 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useCreateApplication() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: ApplicationInput) => {
      const res = await fetch("/api/internship-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to add application")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["internship-applications", user?.id] }),
  })
}

export type ApplicationUpdateInput = Partial<ApplicationInput> & { id: string }

export function useUpdateApplication() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({ id, ...input }: ApplicationUpdateInput) => {
      const res = await fetch(`/api/internship-applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to update application")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["internship-applications", user?.id] }),
  })
}

export function useDeleteApplication() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/internship-applications/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete application")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["internship-applications", user?.id] }),
  })
}
