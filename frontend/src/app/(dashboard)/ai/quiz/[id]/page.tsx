"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Check, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { NotchCard } from "@/components/ui/notch-card"
import { useQuiz, useSubmitQuiz } from "@/hooks/use-ai"

export default function QuizPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: quiz, isLoading } = useQuiz(id)
  const submit = useSubmitQuiz(id)

  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }
  if (!quiz || quiz.questions.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <Button variant="ghost" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">Quiz not found.</p>
      </div>
    )
  }

  // ── Review mode (already submitted) ──
  if (quiz.completed) {
    const pct = Math.round((quiz.score / quiz.total) * 100)
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/ai")}
          className="self-start"
        >
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>

        <div className="warm-shadow rounded-2xl border border-border bg-card p-6 text-center">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-secondary/80">
            Quiz result
          </p>
          <p className="mt-1 font-display text-4xl font-extrabold text-foreground">
            {quiz.score} / {quiz.total}
          </p>
          <p
            className={`mt-1 text-sm font-medium ${pct >= 60 ? "text-tertiary" : "text-destructive"}`}
          >
            {pct}% · {pct >= 60 ? "Nice work!" : "Keep practicing"}
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {quiz.questions.map((q, i) => (
            <div
              key={q.id}
              className="warm-shadow rounded-xl border border-border bg-card p-4"
            >
              <p className="mb-3 text-sm font-medium text-foreground">
                {i + 1}. {q.question}
              </p>
              <div className="flex flex-col gap-1.5">
                {q.options.map((opt, oi) => {
                  const isCorrect = oi === q.correctIndex
                  const isPicked = oi === q.selectedIndex
                  return (
                    <div
                      key={oi}
                      className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm ${
                        isCorrect
                          ? "bg-tertiary/10 text-tertiary"
                          : isPicked
                            ? "bg-destructive/10 text-destructive"
                            : "text-muted-foreground"
                      }`}
                    >
                      {isCorrect ? (
                        <Check className="h-4 w-4" />
                      ) : isPicked ? (
                        <X className="h-4 w-4" />
                      ) : (
                        <span className="h-4 w-4" />
                      )}
                      {opt}
                    </div>
                  )
                })}
              </div>
              {q.explanation ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {q.explanation}
                </p>
              ) : null}
            </div>
          ))}
        </div>
        <Button onClick={() => router.push("/ai")}>Back to AI tools</Button>
      </div>
    )
  }

  // ── Take mode ──
  const q = quiz.questions[current]
  const picked = answers[q.id]
  const isLast = current === quiz.questions.length - 1
  const allAnswered = quiz.questions.every((x) => answers[x.id] !== undefined)

  async function onSubmit() {
    if (!quiz) return
    try {
      const payload = quiz.questions.map((x) => ({
        questionId: x.id,
        selectedIndex: answers[x.id] ?? -1,
      }))
      await submit.mutateAsync(payload)
    } catch {
      toast.error("Couldn't submit. Try again.")
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <span className="text-sm text-muted-foreground">
          Question {current + 1} of {quiz.questions.length}
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${((current + 1) / quiz.questions.length) * 100}%` }}
        />
      </div>

      <NotchCard size="lg" className="warm-shadow p-6">
        <p className="mb-4 font-medium text-foreground">{q.question}</p>
        <div className="flex flex-col gap-2">
          {q.options.map((opt, oi) => (
            <button
              key={oi}
              onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
              className={`rounded-lg border px-4 py-2.5 text-left text-sm transition ${
                picked === oi
                  ? "border-primary bg-primary/5 text-foreground"
                  : "border-border hover:bg-muted"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </NotchCard>

      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
          disabled={current === 0}
        >
          Previous
        </Button>
        {isLast ? (
          <Button
            onClick={onSubmit}
            disabled={!allAnswered || submit.isPending}
          >
            {submit.isPending ? "Submitting…" : "Submit quiz"}
          </Button>
        ) : (
          <Button
            onClick={() => setCurrent((c) => c + 1)}
            disabled={picked === undefined}
          >
            Next
          </Button>
        )}
      </div>
    </div>
  )
}
