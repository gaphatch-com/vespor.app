"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable } from "@/lib/degraded"

export type ReviewCard = {
  id: string
  front: string
  back: string
  deckId: string
  ease: number
  intervalDays: number
  reps: number
  dueDate: string
}

/** SM-2-style grade: 0–5, but the review UI only ever sends 2 (Again) through 5 (Easy). */
export type ReviewGrade = 0 | 1 | 2 | 3 | 4 | 5

async function fetchReviewQueue() {
  return fetchDegradable<ReviewCard[]>("/api/flashcards/review", [])
}

export function useReviewQueue() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["flashcards", "review", user?.id],
    queryFn: fetchReviewQueue,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useSubmitReview() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({ id, grade }: { id: string; grade: ReviewGrade }) => {
      const res = await fetch(`/api/flashcards/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade }),
      })
      if (!res.ok) throw new Error("Failed to submit review")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["flashcards", "review", user?.id] }),
  })
}
