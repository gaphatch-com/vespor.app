"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import type { Bucket, Granularity } from "@/lib/expenses"

export const EXPENSE_CATEGORIES = [
  "FOOD",
  "TRANSPORT",
  "RENT",
  "BOOKS_SUPPLIES",
  "SUBSCRIPTIONS",
  "ENTERTAINMENT",
  "HEALTH",
  "OTHER",
] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  FOOD: "Food",
  TRANSPORT: "Transport",
  RENT: "Rent",
  BOOKS_SUPPLIES: "Books & supplies",
  SUBSCRIPTIONS: "Subscriptions",
  ENTERTAINMENT: "Entertainment",
  HEALTH: "Health",
  OTHER: "Other",
}

export type Expense = {
  id: string
  amount: number
  category: ExpenseCategory
  note: string | null
  date: string
  createdAt: string
  updatedAt: string
}

export type ExpenseInput = {
  amount: number
  category?: ExpenseCategory
  note?: string
  date?: string
}

export type ExpenseSummary = {
  granularity: Granularity
  buckets: Bucket[]
  totalsByCategory: Record<string, number>
  grandTotal: number
  count: number
}

async function fetchExpenses(): Promise<Expense[]> {
  const res = await fetch("/api/expenses")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load expenses")
  return res.json()
}

export function useExpenses() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["expenses", user?.id],
    queryFn: fetchExpenses,
    staleTime: 30 * 1000,
  })
}

async function fetchSummary(granularity: Granularity): Promise<ExpenseSummary | null> {
  const res = await fetch(`/api/expenses/summary?granularity=${granularity}`)
  if (res.status === 401 || res.status === 404 || res.status === 503) return null
  if (!res.ok) throw new Error("Failed to load expense summary")
  return res.json()
}

export function useExpenseSummary(granularity: Granularity) {
  const { user } = useUser()
  return useQuery({
    queryKey: ["expenses-summary", user?.id, granularity],
    queryFn: () => fetchSummary(granularity),
    staleTime: 30 * 1000,
  })
}

export function useCreateExpense() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: ExpenseInput) => {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to add expense")
      }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses", user?.id] })
      qc.invalidateQueries({ queryKey: ["expenses-summary", user?.id] })
    },
  })
}

export function useDeleteExpense() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete expense")
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses", user?.id] })
      qc.invalidateQueries({ queryKey: ["expenses-summary", user?.id] })
    },
  })
}

export type SpendSummary = {
  headline: string
  trend: string
  topCategories: { category: string; amount: number; note: string }[]
  tip: string
}

// Ephemeral — not cached in React Query, since re-requesting costs an AI
// generation. The page keeps the last result in local state instead.
export function useSummarizeSpending() {
  return useMutation({
    mutationFn: async (granularity: Granularity) => {
      const res = await fetch("/api/ai/expenses/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ granularity }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(body?.error || "Failed to summarize spending")
      }
      return body as { summary: SpendSummary; granularity: Granularity }
    },
  })
}
