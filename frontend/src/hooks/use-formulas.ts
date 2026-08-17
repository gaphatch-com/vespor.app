"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchDegradable } from "@/lib/degraded"

export type Formula = {
  id: string
  title: string
  latex: string
  order: number
}

async function fetchFormulas(subjectId: string) {
  return fetchDegradable<Formula[]>(`/api/formulas?subjectId=${subjectId}`, [])
}

export function useFormulas(subjectId: string | null) {

  const query = useQuery({
    queryKey: ["formulas", subjectId],
    queryFn: () => fetchFormulas(subjectId as string),
    enabled: Boolean(subjectId),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useCreateFormula(subjectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { title: string; latex: string }) => {
      const res = await fetch("/api/formulas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, ...input }),
      })
      if (!res.ok) throw new Error("Failed to add formula")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["formulas", subjectId] }),
  })
}

export function useDeleteFormula(subjectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/formulas/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete formula")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["formulas", subjectId] }),
  })
}
