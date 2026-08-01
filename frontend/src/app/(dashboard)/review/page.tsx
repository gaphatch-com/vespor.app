"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import {
  AnimatePresence,
  motion,
  tFast,
  tSlow,
  useReducedMotion,
} from "@/lib/motion"
import { useDecks } from "@/hooks/use-ai"
import {
  useReviewQueue,
  useSubmitReview,
  type ReviewCard,
  type ReviewGrade,
} from "@/hooks/use-review"

const GRADES: {
  grade: ReviewGrade
  label: string
  className: string
  /** Semantic token for the tally dot — same mapping as the button itself. */
  dotVar: string
}[] = [
  {
    grade: 2,
    label: "Again",
    className:
      "border border-destructive/40 bg-transparent text-destructive shadow-none hover:bg-destructive/10",
    dotVar: "--destructive",
  },
  {
    grade: 3,
    label: "Hard",
    className: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
    dotVar: "--muted-foreground",
  },
  {
    grade: 4,
    label: "Good",
    className: "bg-primary text-primary-foreground hover:bg-primary/90",
    dotVar: "--primary",
  },
  {
    grade: 5,
    label: "Easy",
    className:
      "border border-tertiary/30 bg-tertiary/10 text-tertiary hover:bg-tertiary/20",
    dotVar: "--tertiary",
  },
]

function CardFace({
  children,
  corner,
  style,
}: {
  children: React.ReactNode
  corner: "front" | "back"
  style?: React.CSSProperties
}) {
  return (
    <div
      className="panel absolute inset-0 flex flex-col items-center justify-center rounded-xl p-8 text-center"
      style={style}
      data-face={corner}
    >
      {children}
    </div>
  )
}

function FlipCard({
  card,
  flipped,
  onFlip,
}: {
  card: ReviewCard
  flipped: boolean
  onFlip: () => void
}) {
  const reduceMotion = useReducedMotion()

  // Reduced motion gets a crossfade instead of a 3D flip — same information,
  // no rotation.
  if (reduceMotion) {
    return (
      <button
        type="button"
        onClick={onFlip}
        className="panel flex min-h-[260px] w-full cursor-pointer flex-col items-center justify-center rounded-xl p-8 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <AnimatePresence mode="wait">
          <motion.p
            key={flipped ? "back" : "front"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={tFast}
            className="font-display text-xl font-semibold text-foreground"
          >
            {flipped ? card.back : card.front}
          </motion.p>
        </AnimatePresence>
      </button>
    )
  }

  return (
    <div className="w-full" style={{ perspective: 1400 }}>
      <motion.div
        onClick={onFlip}
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Show question" : "Show answer"}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onFlip()
          }
        }}
        className="relative min-h-[260px] w-full cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={tSlow}
      >
        <CardFace corner="front" style={{ backfaceVisibility: "hidden" }}>
          <p className="font-display text-xl font-semibold text-foreground">
            {card.front}
          </p>
        </CardFace>
        <CardFace
          corner="back"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <p className="font-display text-xl font-semibold text-foreground">
            {card.back}
          </p>
        </CardFace>
      </motion.div>
    </div>
  )
}

export default function ReviewPage() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useReviewQueue()
  const submitReview = useSubmitReview()
  // Deck titles only, for the "which deck is this card from" label — the
  // queue mixes decks with no way to tell otherwise.
  const decks = useDecks()

  const [queue, setQueue] = useState<ReviewCard[]>([])
  const [initialCount, setInitialCount] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [initialized, setInitialized] = useState(false)
  // Running scorecard for this session — momentum you can see, not just a
  // percentage. Resets naturally on next visit (session-local by design).
  const [tally, setTally] = useState<Record<2 | 3 | 4 | 5, number>>({
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  })

  useEffect(() => {
    if (data && !initialized) {
      setQueue(data)
      setInitialCount(data.length)
      setInitialized(true)
    }
  }, [data, initialized])

  const current = queue[0]
  const doneCount = initialCount - queue.length
  const behind = Math.min(2, Math.max(0, queue.length - 1))
  const deckTitle = decks.data?.find((d) => d.id === current?.deckId)?.title

  function grade(g: ReviewGrade) {
    if (!current) return
    if (g === 2 || g === 3 || g === 4 || g === 5) {
      setTally((t) => ({ ...t, [g]: t[g] + 1 }))
    }
    submitReview.mutate(
      { id: current.id, grade: g },
      {
        onError: () =>
          toast.error("Couldn't save that review. It'll come up again."),
      }
    )
    // "Again" (grade < 3) relearns within this session: send the card to the
    // back of the queue instead of clearing it. The server reads fresh card
    // state on each grade, so re-grading it later stays SM-2-correct.
    setQueue((q) => (g < 3 ? [...q.slice(1), q[0]] : q.slice(1)))
    setFlipped(false)
  }

  // Keyboard grading (1–4) once the answer is showing — the reveal itself
  // is already reachable via Enter/Space on the focused card. A deck this
  // is meant to be worked through quickly earns real key shortcuts, the
  // same instinct behind /focus's space-to-pause.
  useEffect(() => {
    if (!current || !flipped) return
    function onKey(e: KeyboardEvent) {
      const tag = (document.activeElement?.tagName ?? "").toLowerCase()
      if (tag === "input" || tag === "textarea") return
      const idx = ["1", "2", "3", "4"].indexOf(e.key)
      if (idx === -1) return
      e.preventDefault()
      grade(GRADES[idx].grade)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, flipped])

  const header = (
    <PageHeader
      eyebrow="Study · Review"
      title="Review"
      accent="ritual"
      subtitle="Spaced repetition for the cards you've made."
      actions={
        <StatusLamp
          tone={!current ? "safe" : "live"}
          label={!current ? "Deck clear" : "Reviewing"}
        />
      }
    />
  )

  if (isPending || (!initialized && !isError && !degraded)) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-6">
        {header}
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-6">
        {header}
        <ErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6">
      {header}

      {!current ? (
        <EmptyState
          icon={CheckCircle2}
          title="You're all caught up"
          description="No cards due for review right now. Check back tomorrow."
          action={{
            label: "Make more cards",
            onClick: () => router.push("/ai"),
          }}
        />
      ) : (
        <Panel title="Flashcards" bodyClassName="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex items-end justify-between gap-3">
              <div className="flex items-baseline gap-1.5">
                <span className="readout font-display text-2xl font-semibold tracking-tight text-foreground">
                  {doneCount}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  of {initialCount} cleared
                </span>
              </div>
              {deckTitle ? (
                <span className="max-w-[45%] truncate font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
                  {deckTitle}
                </span>
              ) : null}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] [transition-duration:var(--dur-base)] [transition-timing-function:var(--ease-out)]"
                style={{
                  width: `${(doneCount / initialCount) * 100}%`,
                }}
              />
            </div>
            {doneCount > 0 ? (
              <div className="flex items-center gap-3 pt-0.5">
                {GRADES.map((g) => (
                  <span
                    key={g.grade}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                  >
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: `hsl(var(${g.dotVar}))` }}
                    />
                    <span className="readout tabular-nums">
                      {tally[g.grade as 2 | 3 | 4 | 5]}
                    </span>
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          {/* Deck-stack: two faint panel layers peek out behind the face,
              trimmed to at most two regardless of how many are actually
              left — a sense of "more behind this one," not a literal count
              (the number is already stated above). */}
          <div className="relative">
            {behind >= 2 ? (
              <div
                aria-hidden
                className="panel absolute inset-x-5 top-0 h-[260px] rounded-xl opacity-35"
              />
            ) : null}
            {behind >= 1 ? (
              <div
                aria-hidden
                className="panel absolute inset-x-2.5 top-1.5 h-[260px] rounded-xl opacity-60"
              />
            ) : null}
            <div className="relative">
              <FlipCard
                card={current}
                flipped={flipped}
                onFlip={() => setFlipped((f) => !f)}
              />
            </div>
          </div>

          {!flipped ? (
            <p className="text-center text-xs font-medium text-muted-foreground">
              Tap the card (or press space) to reveal the answer
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {GRADES.map((g) => (
                  <Button
                    key={g.grade}
                    type="button"
                    className={g.className}
                    onClick={() => grade(g.grade)}
                  >
                    {g.label}
                  </Button>
                ))}
              </div>
              <p className="text-center text-xs text-muted-foreground">
                Or press 1–4
              </p>
            </div>
          )}
        </Panel>
      )}
    </div>
  )
}
