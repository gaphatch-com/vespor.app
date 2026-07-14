"use client"

import { useState } from "react"
import { RotateCw, ArrowRight } from "lucide-react"

const cards = [
  {
    subject: "Physics",
    q: "State Newton's second law of motion.",
    a: "The rate of change of momentum is proportional to the applied force: F = ma.",
  },
  {
    subject: "Biology",
    q: "What is osmosis?",
    a: "The movement of a solvent across a semipermeable membrane from a region of lower to higher solute concentration.",
  },
  {
    subject: "CS",
    q: "Time complexity of binary search?",
    a: "O(log n) — the search space halves every step.",
  },
]

/** Live, tappable AI-flashcard demo — flip to reveal the answer, cycle cards. */
export function FlashcardDemo() {
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const card = cards[i]

  return (
    <div className="mx-auto w-full max-w-sm select-none">
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="group relative block w-full text-left"
        aria-label="Flip flashcard"
      >
        <div className="ruled-lines flex min-h-[220px] flex-col rounded-lg border border-border bg-background p-6 shadow-[0_18px_50px_-15px_hsl(var(--foreground)/0.35)] transition-transform group-active:scale-[0.99]">
          <div className="flex items-center justify-between">
            <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              AI Flashcard
            </span>
            <span className="rounded-sm bg-secondary/10 px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wide text-secondary">
              {flipped ? "Answer" : "Question"}
            </span>
          </div>

          <div className="perforation mt-4" />

          <div className="mt-5 flex flex-1 flex-col">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">
              {card.subject}
            </span>
            <p className="mt-2 font-display text-xl font-bold leading-snug">
              {flipped ? card.a : card.q}
            </p>
          </div>

          <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
            <RotateCw className="h-3.5 w-3.5" />
            Tap the card to {flipped ? "see the question" : "reveal the answer"}
          </p>
        </div>
      </button>

      <div className="mt-3 flex items-center justify-between">
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          Card {i + 1} / {cards.length}
        </span>
        <button
          type="button"
          onClick={() => {
            setFlipped(false)
            setI((n) => (n + 1) % cards.length)
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium transition hover:bg-accent"
        >
          Next card <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
