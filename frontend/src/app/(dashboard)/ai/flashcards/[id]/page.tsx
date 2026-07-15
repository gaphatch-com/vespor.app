"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, ChevronLeft, ChevronRight, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { useDeck, useDeleteDeck } from "@/hooks/use-ai"

export default function FlashcardStudyPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: deck, isLoading } = useDeck(id)
  const del = useDeleteDeck()
  const confirm = useConfirm()

  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-md" />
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
      <div className="cr-boot flex items-center justify-between">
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
            className="pressable text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="cr-boot">
        <p className="label-mono text-secondary">FLASHCARDS</p>
        <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-foreground">
          {deck.title}
        </h1>
      </div>

      {/* Card instrument */}
      <Panel
        className="cr-boot"
        bodyClassName="p-0"
        headerRight={
          <StatusLamp
            tone={flipped ? "safe" : "live"}
            label={flipped ? "ANSWER" : "QUESTION"}
          />
        }
      >
        <button
          onClick={() => setFlipped((f) => !f)}
          className="pressable flex min-h-64 w-full flex-col items-center justify-center gap-3 p-8 text-center"
        >
          <p className="text-lg font-medium text-foreground">
            {flipped ? card.back : card.front}
          </p>
          <span className="label-mono">
            TAP TO {flipped ? "SEE QUESTION" : "REVEAL ANSWER"}
          </span>
        </button>
      </Panel>

      {/* Nav */}
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          className="pressable"
          onClick={() => go(-1)}
          disabled={index === 0}
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        {index === cards.length - 1 ? (
          <Button className="pressable" onClick={() => router.push("/ai")}>
            Done
          </Button>
        ) : (
          <Button variant="secondary" className="pressable" onClick={() => go(1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
