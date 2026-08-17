import type { ExpenseCategory } from "@/features/expenses/hooks/use-expenses"

// Semantic tokens only (no hardcoded hex), cycled with opacity to get 8
// distinguishable slices from a 3-color palette.
export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  FOOD: "hsl(var(--primary))",
  TRANSPORT: "hsl(var(--tertiary))",
  RENT: "hsl(var(--destructive))",
  BOOKS_SUPPLIES: "hsl(var(--primary) / 0.55)",
  SUBSCRIPTIONS: "hsl(var(--tertiary) / 0.55)",
  ENTERTAINMENT: "hsl(var(--destructive) / 0.55)",
  HEALTH: "hsl(var(--primary) / 0.3)",
  OTHER: "hsl(var(--muted-foreground))",
}

export function formatInr(n: number) {
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
}
