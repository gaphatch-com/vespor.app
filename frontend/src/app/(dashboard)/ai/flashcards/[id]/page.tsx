"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, ChevronLeft, ChevronRight, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDeck, useDeleteDeck } from "@/hooks/use-ai"

export default function FlashcardStudyPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: deck, isLoading } = useDeck(id)
  const del = useDeleteDeck()

  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }
  if (!deck || deck.flashcards.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <Button variant="ghost" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">Deck not found.</p>
      </div>
    )
  }

  const cards = deck.flashcards
  const card = cards[index]

  function go(delta: number) {
    setFlipped(false)
    setIndex((i) => Math.min(cards.length - 1, Math.max(0, i + delta)))
  }

  async function onDelete() {
    if (!window.confirm(`Delete "${deck!.title}"?`)) return
    try {
      await del.mutateAsync(id)
      router.push("/ai")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            Card {index + 1} of {cards.length}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label="Delete deck"
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <h1 className="font-display text-xl font-extrabold">{deck.title}</h1>

      {/* Card */}
      <button
        onClick={() => setFlipped((f) => !f)}
        className="flex min-h-64 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-8 text-center shadow-sm transition hover:border-primary/40"
      >
        <span className="text-xs uppercase tracking-wide text-muted-foreground">
          {flipped ? "Answer" : "Question"}
        </span>
        <p className="text-lg font-medium text-foreground">
          {flipped ? card.back : card.front}
        </p>
        <span className="mt-2 text-xs text-muted-foreground">
          Tap to {flipped ? "see question" : "reveal answer"}
        </span>
      </button>

      {/* Nav */}
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          onClick={() => go(-1)}
          disabled={index === 0}
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        {index === cards.length - 1 ? (
          <Button onClick={() => router.push("/ai")}>Done</Button>
        ) : (
          <Button variant="secondary" onClick={() => go(1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
