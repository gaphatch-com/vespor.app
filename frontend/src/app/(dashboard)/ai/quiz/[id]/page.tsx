"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Check, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { ErrorCard } from "@/components/shared/async-states"
import { useQuiz, useSubmitQuiz } from "@/hooks/use-ai"

export default function QuizPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: quiz, isPending, isError, degraded, refetch } = useQuiz(id)
  const submit = useSubmitQuiz(id)

  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  // Display name derived client-side at creation (spec §6) and carried in the
  // URL — the quiz API stores no title. Read via window.location so no
  // Suspense boundary is needed.
  const [quizName, setQuizName] = useState("Quiz")

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("name")
    if (n) setQuizName(n)
  }, [])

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
          title="Couldn't load this quiz"
          onRetry={() => void refetch()}
        />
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
    const tone: LampTone = pct >= 60 ? "safe" : "danger"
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

        <Panel
          bodyClassName="p-6 text-center"
          headerRight={
            <StatusLamp
              tone={tone}
              label={pct >= 60 ? "Passed" : "Below the line"}
            />
          }
          title="Quiz result"
        >
          <p className="readout font-display text-4xl font-semibold text-foreground">
            {quiz.score} / {quiz.total}
          </p>
          <p
            className={`mt-1 text-xs font-medium ${pct >= 60 ? "text-tertiary" : "text-destructive"}`}
          >
            {pct}% · {pct >= 60 ? "Nice work" : "Keep practicing"}
          </p>
        </Panel>

        <div className="flex flex-col gap-4">
          {quiz.questions.map((q, i) => (
            <Panel key={q.id} title={`Question ${i + 1}`}>
              <p className="mb-3 text-sm font-medium text-foreground">
                {q.question}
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
            </Panel>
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
  const progressPct = ((current + 1) / quiz.questions.length) * 100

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
        <span className="readout text-xs text-muted-foreground">
          {String(current + 1).padStart(2, "0")} /{" "}
          {String(quiz.questions.length).padStart(2, "0")}
        </span>
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground">Quiz</p>
        <h1 className="mt-1 truncate font-display text-xl font-semibold tracking-tight text-foreground">
          {quizName}
        </h1>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] [transition-duration:var(--dur-base)] [transition-timing-function:var(--ease-out)]"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <Panel bodyClassName="p-6" title="Question">
        <p className="mb-4 font-medium text-foreground">{q.question}</p>
        <div className="flex flex-col gap-2">
          {q.options.map((opt, oi) => (
            <button
              key={oi}
              onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
              className={`rounded-xl border px-4 py-2.5 text-left text-sm transition-colors duration-150 ${
                picked === oi
                  ? "border-primary bg-primary/5 text-foreground"
                  : "border-border hover:bg-muted"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </Panel>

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
            disabled={!allAnswered}
            loading={submit.isPending}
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
