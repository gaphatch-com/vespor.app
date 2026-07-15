"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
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
    className: "bg-tertiary text-tertiary-foreground hover:bg-tertiary/90",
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
      className="panel tick-corners absolute inset-0 flex flex-col items-center justify-center rounded-md p-8 text-center"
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
        className="panel tick-corners scanlines flex min-h-[260px] w-full cursor-pointer flex-col items-center justify-center rounded-md p-8 text-center"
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
        className="relative min-h-[260px] w-full cursor-pointer"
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
    <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="label-mono text-primary">SPACED REPETITION // DECK</p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
          Review
        </h1>
      </div>
      <StatusLamp
        tone={!current ? "safe" : "live"}
        label={!current ? "DECK CLEAR" : "REVIEWING"}
      />
    </div>
  )

  if (isLoading || !initialized) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-5">
        {header}
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-5">
      {header}

      {!current ? (
        <EmptyState
          icon={CheckCircle2}
          title="You're all caught up"
          description="No cards due for review right now. Check back tomorrow."
        />
      ) : (
        <Panel title="REVIEW // DECK" bodyClassName="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <span className="label-mono">
              {String(doneCount).padStart(2, "0")} /{" "}
              {String(initialCount).padStart(2, "0")} CLEARED
            </span>
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{
                  width: `${(doneCount / initialCount) * 100}%`,
                  boxShadow: "0 0 8px hsl(var(--primary) / 0.6)",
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
            <p className="label-mono text-center">
              TAP THE CARD TO REVEAL THE ANSWER
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {GRADES.map((g) => (
                <Button
                  key={g.grade}
                  type="button"
                  className={`pressable ${g.className}`}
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
