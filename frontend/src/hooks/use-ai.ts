"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

async function errorMessage(res: Response, fallback: string) {
  const j = (await res.json().catch(() => ({}))) as { error?: string }
  return j.error || fallback
}

// ── Usage ──────────────────────────────────────────────────────────────
export type AiUsage = {
  used: number
  limit: number | null
  pro: boolean
  aiReady: boolean
}

export function useAiUsage() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["ai-usage", user?.id],
    queryFn: async (): Promise<AiUsage> => {
      const res = await fetch("/api/ai/usage")
      if (!res.ok) return { used: 0, limit: 3, pro: false, aiReady: false }
      return res.json()
    },
    staleTime: 10 * 1000,
  })
}

// ── Flashcards ─────────────────────────────────────────────────────────
export type Deck = {
  id: string
  title: string
  cardCount: number
  createdAt: string
}
export type Flashcard = { id: string; front: string; back: string }
export type DeckWithCards = Deck & { flashcards: Flashcard[] }

export function useDecks() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["decks", user?.id],
    queryFn: async (): Promise<Deck[]> => {
      const res = await fetch("/api/flashcards")
      if (res.status === 401 || res.status === 503) return []
      if (!res.ok) throw new Error("Failed to load decks")
      return res.json()
    },
    staleTime: 30 * 1000,
  })
}

export function useDeck(id: string) {
  const { user } = useUser()

  return useQuery({
    queryKey: ["deck", user?.id, id],
    queryFn: async (): Promise<DeckWithCards | null> => {
      const res = await fetch(`/api/flashcards/${id}`)
      if (res.status === 404) return null
      if (!res.ok) throw new Error("Failed to load deck")
      return res.json()
    },
  })
}

export function useGenerateFlashcards() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: {
      sourceText: string
      deckTitle?: string
      cardCount?: number
      subjectId?: string | null
    }): Promise<{ deckId: string }> => {
      const res = await fetch("/api/ai/flashcards/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error(await errorMessage(res, "Generation failed"))
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["decks", user?.id] })
      qc.invalidateQueries({ queryKey: ["ai-usage", user?.id] })
    },
  })
}

export function useDeleteDeck() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/flashcards/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Delete failed")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["decks", user?.id] }),
  })
}

// ── Quiz ───────────────────────────────────────────────────────────────
export type QuizQuestion = {
  id: string
  question: string
  options: string[]
  correctIndex?: number
  selectedIndex?: number | null
  explanation?: string | null
}
export type QuizData = {
  id: string
  total: number
  score: number
  completed: boolean
  questions: QuizQuestion[]
}

export function useGenerateQuiz() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: {
      sourceText: string
      questionCount?: number
      subjectId?: string | null
    }): Promise<{ sessionId: string }> => {
      const res = await fetch("/api/ai/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error(await errorMessage(res, "Generation failed"))
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-usage", user?.id] }),
  })
}

export function useQuiz(id: string) {
  const { user } = useUser()

  return useQuery({
    queryKey: ["quiz", user?.id, id],
    queryFn: async (): Promise<QuizData | null> => {
      const res = await fetch(`/api/quiz/${id}`)
      if (res.status === 404) return null
      if (!res.ok) throw new Error("Failed to load quiz")
      return res.json()
    },
  })
}

export function useSubmitQuiz(id: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (
      answers: { questionId: string; selectedIndex: number }[]
    ): Promise<{ score: number; total: number }> => {
      const res = await fetch(`/api/quiz/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      })
      if (!res.ok) throw new Error("Couldn't submit quiz")
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quiz", user?.id, id] })
      qc.invalidateQueries({ queryKey: ["ai-usage", user?.id] })
    },
  })
}

// ── Concept explainer ──────────────────────────────────────────────────
export type Explanation = {
  title: string
  summary: string
  sections: { heading: string; body: string }[]
  analogy: string
  keyTerms: { term: string; definition: string }[]
}

export function useExplain() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: {
      topic: string
      level?: "beginner" | "advanced"
    }): Promise<{ explanation: Explanation }> => {
      const res = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error(await errorMessage(res, "Generation failed"))
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-usage", user?.id] }),
  })
}

// ── Mind map ───────────────────────────────────────────────────────────
export type MindMap = {
  central: string
  branches: { label: string; children: string[] }[]
}

export function useMindMap() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: {
      topic: string
    }): Promise<{ mindmap: MindMap }> => {
      const res = await fetch("/api/ai/mindmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error(await errorMessage(res, "Generation failed"))
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-usage", user?.id] }),
  })
}
