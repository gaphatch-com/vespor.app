"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Check, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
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
        <Skeleton className="h-64 w-full rounded-md" />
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
          className="cr-boot self-start"
        >
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>

        <Panel
          scan
          className="cr-boot"
          bodyClassName="p-6 text-center"
          headerRight={
            <StatusLamp
              tone={tone}
              label={pct >= 60 ? "PASSED" : "BELOW LINE"}
            />
          }
          title="QUIZ // RESULT"
        >
          <p className="readout text-glow font-display text-4xl font-bold text-foreground">
            {quiz.score} / {quiz.total}
          </p>
          <p
            className={`mt-1 label-mono ${pct >= 60 ? "text-tertiary" : "text-destructive"}`}
          >
            {pct}% · {pct >= 60 ? "NICE WORK" : "KEEP PRACTICING"}
          </p>
        </Panel>

        <div className="flex flex-col gap-4">
          {quiz.questions.map((q, i) => (
            <Panel
              key={q.id}
              className="cr-boot"
              title={`Q${String(i + 1).padStart(2, "0")}`}
            >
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
        <Button className="pressable" onClick={() => router.push("/ai")}>
          Back to AI tools
        </Button>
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
      <div className="cr-boot flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <span className="readout text-xs text-muted-foreground">
          {String(current + 1).padStart(2, "0")} /{" "}
          {String(quiz.questions.length).padStart(2, "0")}
        </span>
      </div>

      <div className="cr-boot h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="glow-primary h-full rounded-full bg-primary transition-all"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <Panel className="cr-boot" bodyClassName="p-6" title="QUESTION">
        <p className="mb-4 font-medium text-foreground">{q.question}</p>
        <div className="flex flex-col gap-2">
          {q.options.map((opt, oi) => (
            <button
              key={oi}
              onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
              className={`pressable rounded-md border px-4 py-2.5 text-left text-sm transition-colors ${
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
          className="pressable"
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
          disabled={current === 0}
        >
          Previous
        </Button>
        {isLast ? (
          <Button
            className="pressable"
            onClick={onSubmit}
            disabled={!allAnswered || submit.isPending}
          >
            {submit.isPending ? "Submitting…" : "Submit quiz"}
          </Button>
        ) : (
          <Button
            className="pressable"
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
