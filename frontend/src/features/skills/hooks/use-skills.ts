"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchDegradable } from "@/lib/degraded"

export const SKILL_LEVELS = [
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
  "EXPERT",
] as const
export type SkillLevel = (typeof SKILL_LEVELS)[number]

export const SKILL_LEVEL_LABELS: Record<SkillLevel, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  EXPERT: "Expert",
}

export type Skill = {
  id: string
  name: string
  level: SkillLevel
  createdAt: string
  updatedAt: string
}

async function fetchSkills() {
  return fetchDegradable<Skill[]>("/api/skills", [])
}

export function useSkills() {
  const query = useQuery({
    queryKey: ["skills"],
    queryFn: fetchSkills,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useCreateSkill() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { name: string; level?: SkillLevel }) => {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to add skill")
      }
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["skills"] }),
  })
}

export function useUpdateSkill() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      level,
    }: {
      id: string
      level: SkillLevel
    }) => {
      const res = await fetch(`/api/skills/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level }),
      })
      if (!res.ok) throw new Error("Failed to update skill")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["skills"] }),
  })
}

export function useDeleteSkill() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/skills/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete skill")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["skills"] }),
  })
}
