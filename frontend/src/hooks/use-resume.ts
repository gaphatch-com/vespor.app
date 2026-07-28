"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

// ── Profile ──────────────────────────────────────────────────────────────

export type ResumeProfile = {
  fullName: string | null
  email: string | null
  phone: string | null
  location: string | null
  linkedin: string | null
  github: string | null
  website: string | null
  summary: string | null
} | null

export type ResumeProfileInput = Partial<{
  fullName: string
  email: string
  phone: string
  location: string
  linkedin: string
  github: string
  website: string
  summary: string
}>

async function fetchProfile(): Promise<ResumeProfile> {
  const res = await fetch("/api/resume/profile")
  if (res.status === 401 || res.status === 404 || res.status === 503) return null
  if (!res.ok) throw new Error("Failed to load resume profile")
  return res.json()
}

export function useResumeProfile() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["resume-profile", user?.id],
    queryFn: fetchProfile,
    staleTime: 30 * 1000,
  })
}

export function useSaveResumeProfile() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: ResumeProfileInput) => {
      const res = await fetch("/api/resume/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to save profile")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["resume-profile", user?.id] }),
  })
}

// ── Education ────────────────────────────────────────────────────────────

export type ResumeEducation = {
  id: string
  institution: string
  degree: string
  fieldOfStudy: string | null
  startDate: string | null
  endDate: string | null
  gpa: string | null
}

export type ResumeEducationInput = {
  institution: string
  degree: string
  fieldOfStudy?: string
  startDate?: string
  endDate?: string
  gpa?: string
}

async function fetchEducation(): Promise<ResumeEducation[]> {
  const res = await fetch("/api/resume/education")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load education")
  return res.json()
}

export function useResumeEducation() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["resume-education", user?.id],
    queryFn: fetchEducation,
    staleTime: 30 * 1000,
  })
}

export function useAddEducation() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: ResumeEducationInput) => {
      const res = await fetch("/api/resume/education", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to add education")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["resume-education", user?.id] }),
  })
}

export function useDeleteEducation() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/resume/education/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete education")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["resume-education", user?.id] }),
  })
}

// ── Experience ───────────────────────────────────────────────────────────

export type ResumeExperience = {
  id: string
  company: string
  title: string
  location: string | null
  startDate: string | null
  endDate: string | null
  current: boolean
  bullets: string[]
}

export type ResumeExperienceInput = {
  company: string
  title: string
  location?: string
  startDate?: string
  endDate?: string
  current?: boolean
  bullets?: string[]
}

async function fetchExperience(): Promise<ResumeExperience[]> {
  const res = await fetch("/api/resume/experience")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load experience")
  return res.json()
}

export function useResumeExperience() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["resume-experience", user?.id],
    queryFn: fetchExperience,
    staleTime: 30 * 1000,
  })
}

export function useAddExperience() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: ResumeExperienceInput) => {
      const res = await fetch("/api/resume/experience", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to add experience")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["resume-experience", user?.id] }),
  })
}

export function useDeleteExperience() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/resume/experience/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete experience")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["resume-experience", user?.id] }),
  })
}

// ── Projects ─────────────────────────────────────────────────────────────

export type ResumeProject = {
  id: string
  name: string
  description: string | null
  techStack: string[]
  link: string | null
}

export type ResumeProjectInput = {
  name: string
  description?: string
  techStack?: string[]
  link?: string
}

async function fetchProjects(): Promise<ResumeProject[]> {
  const res = await fetch("/api/resume/projects")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load projects")
  return res.json()
}

export function useResumeProjects() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["resume-projects", user?.id],
    queryFn: fetchProjects,
    staleTime: 30 * 1000,
  })
}

export function useAddProject() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: ResumeProjectInput) => {
      const res = await fetch("/api/resume/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to add project")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["resume-projects", user?.id] }),
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/resume/projects/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete project")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["resume-projects", user?.id] }),
  })
}
