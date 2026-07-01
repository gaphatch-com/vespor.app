"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Layers, ListChecks, Sparkles, Wand2 } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useSubjects } from "@/hooks/use-subjects"
import {
  useAiUsage,
  useDecks,
  useGenerateFlashcards,
  useGenerateQuiz,
} from "@/hooks/use-ai"

const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"

export default function AiToolsPage() {
  const router = useRouter()
  const { data: usage } = useAiUsage()
  const { data: subjects } = useSubjects()
  const { data: decks, isLoading: decksLoading } = useDecks()
  const genCards = useGenerateFlashcards()
  const genQuiz = useGenerateQuiz()

  const [mode, setMode] = useState<"flashcards" | "quiz">("flashcards")
  const [text, setText] = useState("")
  const [count, setCount] = useState(10)
  const [subjectId, setSubjectId] = useState("")

  const pending = genCards.isPending || genQuiz.isPending

  async function onGenerate() {
    if (text.trim().length < 40) {
      toast.error("Paste at least a paragraph of notes.")
      return
    }
    try {
      if (mode === "flashcards") {
        const { deckId } = await genCards.mutateAsync({
          sourceText: text,
          cardCount: count,
          subjectId: subjectId || null,
        })
        router.push(`/ai/flashcards/${deckId}`)
      } else {
        const { sessionId } = await genQuiz.mutateAsync({
          sourceText: text,
          questionCount: Math.min(count, 15),
          subjectId: subjectId || null,
        })
        router.push(`/ai/quiz/${sessionId}`)
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Generation failed")
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          AI study tools
        </h1>
        <p className="text-sm text-muted-foreground">
          Turn your notes into flashcards and quizzes in seconds.
        </p>
      </div>

      {/* Usage banner */}
      {usage ? (
        usage.pro ? (
          <div className="rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
            ⚡ Pro — unlimited AI generations
          </div>
        ) : (
          <div className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
            {usage.used} of {usage.limit} free AI generations used today
            {usage.used >= (usage.limit ?? 3)
              ? " — come back tomorrow or upgrade to Pro."
              : "."}
          </div>
        )
      ) : null}

      {/* Generator */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Wand2 className="h-4 w-4 text-primary" /> Generate from your notes
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={mode === "flashcards" ? "default" : "secondary"}
              size="sm"
              onClick={() => setMode("flashcards")}
            >
              <Layers className="h-4 w-4" /> Flashcards
            </Button>
            <Button
              type="button"
              variant={mode === "quiz" ? "default" : "secondary"}
              size="sm"
              onClick={() => setMode("quiz")}
            >
              <ListChecks className="h-4 w-4" /> Quiz
            </Button>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your notes or any text here…"
            rows={7}
            className={fieldClass}
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {mode === "flashcards" ? "Cards" : "Questions"}: {count}
              </label>
              <input
                type="range"
                min={3}
                max={mode === "flashcards" ? 20 : 15}
                value={Math.min(count, mode === "flashcards" ? 20 : 15)}
                onChange={(e) => setCount(Number(e.target.value))}
                className="accent-primary"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Subject (optional)
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className={fieldClass}
              >
                <option value="">None</option>
                {(subjects ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Button onClick={onGenerate} disabled={pending}>
            <Sparkles className="h-4 w-4" />
            {pending
              ? "Generating…"
              : mode === "flashcards"
                ? "Generate flashcards"
                : "Generate quiz"}
          </Button>
        </CardContent>
      </Card>

      {/* Recent decks */}
      <div>
        <h2 className="mb-3 font-display text-lg font-bold">
          Your flashcard decks
        </h2>
        {decksLoading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : decks && decks.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {decks.map((d) => (
              <button
                key={d.id}
                onClick={() => router.push(`/ai/flashcards/${d.id}`)}
                className="flex items-center justify-between rounded-xl border border-border bg-surface p-4 text-left transition hover:border-primary/40"
              >
                <div>
                  <p className="font-medium text-foreground">{d.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.cardCount} cards
                  </p>
                </div>
                <Layers className="h-5 w-5 text-muted-foreground" />
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No decks yet — generate your first above.
          </p>
        )}
      </div>
    </div>
  )
}
