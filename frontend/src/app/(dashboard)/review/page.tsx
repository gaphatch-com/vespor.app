"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import {
  useReviewQueue,
  useSubmitReview,
  type ReviewCard,
  type ReviewGrade,
} from "@/hooks/use-review"

const GRADES: { grade: ReviewGrade; label: string; className: string }[] = [
  {
    grade: 2,
    label: "Again",
    className:
      "border border-destructive/40 bg-transparent text-destructive shadow-none hover:bg-destructive/10",
  },
  {
    grade: 3,
    label: "Hard",
    className: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
  },
  {
    grade: 4,
    label: "Good",
    className: "bg-primary text-primary-foreground hover:bg-primary/90",
  },
  {
    grade: 5,
    label: "Easy",
    className:
      "border border-tertiary/30 bg-tertiary/10 text-tertiary hover:bg-tertiary/20",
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
            transition={{ duration: 0.15 }}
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
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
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
  const { data, isLoading } = useReviewQueue()
  const submitReview = useSubmitReview()

  const [queue, setQueue] = useState<ReviewCard[]>([])
  const [initialCount, setInitialCount] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    if (data && !initialized) {
      setQueue(data)
      setInitialCount(data.length)
      setInitialized(true)
    }
  }, [data, initialized])

  const current = queue[0]
  const doneCount = initialCount - queue.length

  function grade(g: ReviewGrade) {
    if (!current) return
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

  const header = (
    <PageHeader
      title="Review"
      subtitle="Spaced repetition for the cards you've made."
      action={
        <StatusLamp
          tone={!current ? "safe" : "live"}
          label={!current ? "Deck clear" : "Reviewing"}
        />
      }
    />
  )

  if (isLoading || !initialized) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-6">
        {header}
        <Skeleton className="h-64 w-full rounded-xl" />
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
        />
      ) : (
        <Panel title="Flashcards" bodyClassName="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {doneCount} of {initialCount} cleared
            </span>
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{
                  width: `${(doneCount / initialCount) * 100}%`,
                }}
              />
            </div>
          </div>

          <FlipCard
            card={current}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
          />

          {!flipped ? (
            <p className="text-center text-xs font-medium text-muted-foreground">
              Tap the card to reveal the answer
            </p>
          ) : (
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
          )}
        </Panel>
      )}
    </div>
  )
}
