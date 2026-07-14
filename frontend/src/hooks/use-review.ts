"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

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

async function fetchReviewQueue(): Promise<ReviewCard[]> {
  const res = await fetch("/api/flashcards/review")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load review queue")
  return res.json()
}

export function useReviewQueue() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["flashcards", "review", user?.id],
    queryFn: fetchReviewQueue,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })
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
