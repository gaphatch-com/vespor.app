"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  useCreateExpense,
  EXPENSE_CATEGORIES,
  CATEGORY_LABELS,
  type ExpenseCategory,
} from "@/features/expenses/hooks/use-expenses"

export function AddExpenseForm() {
  const create = useCreateExpense()
  const [amount, setAmount] = useState("")
  const [category, setCategory] = useState<ExpenseCategory>("FOOD")
  const [note, setNote] = useState("")

  async function submit() {
    const value = Number(amount)
    if (!value || value <= 0) {
      toast.error("Enter an amount")
      return
    }
    try {
      await create.mutateAsync({
        amount: value,
        category,
        note: note.trim() || undefined,
      })
      setAmount("")
      setNote("")
      toast.success("Expense logged")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't log expense")
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Amount
        </label>
        <Input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Category
        </label>
        <Select
          value={category}
          onValueChange={(v) => setCategory(v as ExpenseCategory)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXPENSE_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-2 flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Note (optional)
        </label>
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Canteen lunch"
        />
      </div>
      <Button
        type="button"
        className="pressable shrink-0"
        disabled={create.isPending || !amount}
        onClick={submit}
      >
        <Plus className="h-4 w-4" />
        Add
      </Button>
    </div>
  )
}
