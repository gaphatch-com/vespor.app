"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react"
import { Chip } from "@/features/marketing/components/ui"

const CARDS = [
  {
    q: "What does normalisation remove from a database?",
    a: "Redundant data and the update anomalies it causes, by splitting tables so each fact is stored once.",
  },
  {
    q: "What is the time complexity of binary search?",
    a: "O(log n): each step halves the part of the sorted list still being searched.",
  },
  {
    q: "State Ohm's law.",
    a: "The current through a conductor is proportional to the voltage across it: V = IR.",
  },
]

/** A preview of AI flashcards, with sample cards (not generated live). */
export function FlashcardDemo() {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const card = CARDS[index]

  function go(delta: number) {
    setIndex((i) => (i + delta + CARDS.length) % CARDS.length)
    setFlipped(false)
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="flex items-center justify-between">
        <Chip tone="neutral">Preview with sample cards</Chip>
        <span className="text-sm font-bold text-m-ink-muted">
          {index + 1} / {CARDS.length}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? `Answer: ${card.a}. Tap to see the question.` : `Question: ${card.q}. Tap to see the answer.`}
        className="mt-3 flex min-h-56 w-full flex-col items-center justify-center rounded-[28px] border-2 border-m-line bg-m-surface p-8 text-center transition-colors hover:border-m-mint"
      >
        <span className="text-xs font-extrabold text-m-mint-deep">{flipped ? "ANSWER" : "QUESTION"}</span>
        <span className="mt-3 text-xl font-black text-m-ink text-balance">{flipped ? card.a : card.q}</span>
        <span className="mt-4 inline-flex items-center gap-1 text-sm text-m-ink-muted">
          <RotateCw className="h-4 w-4" aria-hidden /> Tap to flip
        </span>
      </button>
      <div className="mt-3 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous card"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-m-line bg-m-surface text-m-ink hover:border-m-mint"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next card"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-m-line bg-m-surface text-m-ink hover:border-m-mint"
        >
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}
