"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import type { GradeScale } from "@/lib/grade-scales"
import type { ImportPlan } from "@/lib/import-marks"
import type { MarksColumn } from "@/lib/marks"

export type AssessmentType =
  | "ASSIGNMENT"
  | "QUIZ"
  | "TEST"
  | "MIDTERM"
  | "FINAL_EXAM"
  | "LAB"
  | "PROJECT"
  | "PRESENTATION"

export type AssessmentCategory = "INTERNAL" | "EXTERNAL"

export type Assessment = {
  id: string
  title: string
  type: AssessmentType
  category: AssessmentCategory
  maxMarks: number
  marksObtained: number | null
  scheduledAt: string | null
  dueAt: string | null
}

export type SubjectResult = {
  id: string
  gradeLetter: string | null
  gradeValue: number | null
  creditsSnapshot: number
  countsTowardGpa: boolean
  scaleId: string | null
}

export type SubjectMarksRow = {
  subject: {
    id: string
    name: string
    code: string | null
    color: string | null
    creditHours: number | null
    internalMaxMarks: number | null
    externalMaxMarks: number | null
  }
  assessments: Assessment[]
  internal: MarksColumn
  external: MarksColumn
  splitEnabled: boolean
  totalMarks: number | null
  totalMax: number | null
  totalPercent: number | null
  basisPercent: number | null
  basis: "total" | "internal" | null
  result: SubjectResult | null
}

export type MarksData = {
  subjects: SubjectMarksRow[]
  cgpa: number | null
  gradedCredits: number
}

const EMPTY: MarksData = { subjects: [], cgpa: null, gradedCredits: 0 }

async function fetchMarks(): Promise<MarksData> {
  const res = await fetch("/api/marks")
  if (res.status === 401 || res.status === 404 || res.status === 503)
    return EMPTY
  if (!res.ok) throw new Error("Failed to load marks")
  return res.json()
}

async function fetchScales(): Promise<GradeScale[]> {
  const res = await fetch("/api/grade-scales")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load grade scales")
  return res.json()
}

export function useMarks() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["marks", user?.id],
    queryFn: fetchMarks,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })
}

export function useGradeScales() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["grade-scales", user?.id],
    queryFn: fetchScales,
    // Scales are effectively static; refetching them is wasted work.
    staleTime: 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  })
}

function useInvalidateMarks() {
  const qc = useQueryClient()
  const { user } = useUser()
  return () => qc.invalidateQueries({ queryKey: ["marks", user?.id] })
}

export function useCreateAssessment() {
  const invalidate = useInvalidateMarks()
  return useMutation({
    mutationFn: async (input: {
      subjectId: string
      title: string
      type: AssessmentType
      category: AssessmentCategory
      maxMarks: number
      marksObtained?: number | null
      when?: string | null
    }) => {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? "Failed to add assessment")
      return json
    },
    onSuccess: invalidate,
  })
}

export function useUpdateAssessment() {
  const invalidate = useInvalidateMarks()
  return useMutation({
    mutationFn: async (input: {
      id: string
      marksObtained?: number | null
      title?: string
      maxMarks?: number
      category?: AssessmentCategory
    }) => {
      const { id, ...body } = input
      const res = await fetch(`/api/assessments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const json = await res.json().catch(() => ({}))
      // The message matters here: the mark input shows it inline and rolls the
      // field back, so "Cannot exceed 50." has to survive the round trip.
      if (!res.ok) throw new Error(json.error ?? "Failed to save")
      return json
    },
    onSuccess: invalidate,
  })
}

export function useDeleteAssessment() {
  const invalidate = useInvalidateMarks()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/assessments/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete assessment")
      return res.json()
    },
    onSuccess: invalidate,
  })
}

export function useSaveResult() {
  const invalidate = useInvalidateMarks()
  return useMutation({
    mutationFn: async (input: {
      subjectId: string
      gradeLetter: string | null
      gradeValue: number | null
      scaleId?: string | null
      countsTowardGpa?: boolean
    }) => {
      const { subjectId, ...body } = input
      const res = await fetch(`/api/subject-results/${subjectId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? "Failed to save grade")
      return json
    },
    onSuccess: invalidate,
  })
}

/** The commit writes in one transaction, so the preview reports up front when
 *  a file exceeds what one import can take. */
export type PreviewResult = {
  plan: ImportPlan
  maxRows: number
  tooManyRows: boolean
}

export function usePreviewImport() {
  return useMutation({
    mutationFn: async (csv: string): Promise<PreviewResult> => {
      const res = await fetch("/api/marks/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? "Could not read that file")
      return json
    },
  })
}

export function useCommitImport() {
  const invalidate = useInvalidateMarks()
  return useMutation({
    mutationFn: async (
      csv: string
    ): Promise<{
      ok: boolean
      message?: string
      imported: number
      skipped: number
    }> => {
      const res = await fetch("/api/marks/import/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? "Import failed")
      return json
    },
    onSuccess: invalidate,
  })
}
