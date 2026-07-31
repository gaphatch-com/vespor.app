"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, ChevronLeft, ChevronRight, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { useDeck, useDeleteDeck } from "@/hooks/use-ai"

export default function FlashcardStudyPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: deck, isPending, isError, degraded, refetch } = useDeck(id)
  const del = useDeleteDeck()
  const confirm = useConfirm()

  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)

  if (isPending) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    )
  }
  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => router.push("/ai")}
        >
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <ErrorCard
          title="Couldn't load this deck"
          onRetry={() => void refetch()}
        />
      </div>
    )
  }
  // Final fallback: a deck that loaded fine but has no cards.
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
    if (
      !(await confirm({
        title: `Delete "${deck!.title}"?`,
        description:
          "This will permanently delete this deck and its flashcards. This can't be undone.",
        confirmLabel: "Delete",
        destructive: true,
      }))
    )
      return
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
          <span className="readout text-xs text-muted-foreground">
            {String(index + 1).padStart(2, "0")} /{" "}
            {String(cards.length).padStart(2, "0")}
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

      <div>
        <p className="text-xs font-medium text-muted-foreground">Flashcards</p>
        <h1 className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground">
          {deck.title}
        </h1>
      </div>

      {/* Card */}
      <Panel
        bodyClassName="p-0"
        headerRight={
          <StatusLamp
            tone={flipped ? "safe" : "live"}
            label={flipped ? "Answer" : "Question"}
          />
        }
      >
        <button
          onClick={() => setFlipped((f) => !f)}
          className="flex min-h-64 w-full flex-col items-center justify-center gap-3 p-8 text-center"
        >
          <p className="text-lg font-medium text-foreground">
            {flipped ? card.back : card.front}
          </p>
          <span className="text-xs text-muted-foreground">
            Tap to {flipped ? "see the question" : "reveal the answer"}
          </span>
        </button>
      </Panel>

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
