"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { BrainCircuit, Layers, ListChecks, Sparkles, Wand2 } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ExplanationView } from "@/components/ai/explanation-view"
import { MindMapView } from "@/components/ai/mindmap-view"
import { useSubjects } from "@/hooks/use-subjects"
import {
  useAiUsage,
  useDecks,
  useExplain,
  useGenerateFlashcards,
  useGenerateQuiz,
  useMindMap,
  type Explanation,
  type MindMap,
} from "@/hooks/use-ai"

type Mode = "flashcards" | "quiz" | "explain" | "mindmap"

const MODES: { key: Mode; label: string; icon: typeof Layers }[] = [
  { key: "flashcards", label: "Flashcards", icon: Layers },
  { key: "quiz", label: "Quiz", icon: ListChecks },
  { key: "explain", label: "Explainer", icon: Sparkles },
  { key: "mindmap", label: "Mind map", icon: BrainCircuit },
]

const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"

export default function AiToolsPage() {
  const router = useRouter()
  const { data: usage } = useAiUsage()
  const { data: subjects } = useSubjects()
  const { data: decks, isLoading: decksLoading } = useDecks()
  const genCards = useGenerateFlashcards()
  const genQuiz = useGenerateQuiz()
  const explain = useExplain()
  const mindmap = useMindMap()

  const [mode, setMode] = useState<Mode>("flashcards")
  const [text, setText] = useState("")
  const [count, setCount] = useState(10)
  const [subjectId, setSubjectId] = useState("")
  const [level, setLevel] = useState<"beginner" | "advanced">("beginner")
  const [explanation, setExplanation] = useState<Explanation | null>(null)
  const [mindMapData, setMindMapData] = useState<MindMap | null>(null)

  const pending =
    genCards.isPending ||
    genQuiz.isPending ||
    explain.isPending ||
    mindmap.isPending

  const needsNotes = mode === "flashcards" || mode === "quiz"
  const showsResultInline = mode === "explain" || mode === "mindmap"

  async function onGenerate() {
    const min = needsNotes ? 40 : 3
    if (text.trim().length < min) {
      toast.error(
        needsNotes
          ? "Paste at least a paragraph of notes."
          : "Type a topic or paste some notes."
      )
      return
    }
    setExplanation(null)
    setMindMapData(null)
    try {
      if (mode === "flashcards") {
        const { deckId } = await genCards.mutateAsync({
          sourceText: text,
          cardCount: count,
          subjectId: subjectId || null,
        })
        router.push(`/ai/flashcards/${deckId}`)
      } else if (mode === "quiz") {
        const { sessionId } = await genQuiz.mutateAsync({
          sourceText: text,
          questionCount: Math.min(count, 15),
          subjectId: subjectId || null,
        })
        router.push(`/ai/quiz/${sessionId}`)
      } else if (mode === "explain") {
        const { explanation: exp } = await explain.mutateAsync({
          topic: text,
          level,
        })
        setExplanation(exp)
      } else {
        const { mindmap: map } = await mindmap.mutateAsync({ topic: text })
        setMindMapData(map)
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Generation failed")
    }
  }

  const generateLabel = {
    flashcards: "Generate flashcards",
    quiz: "Generate quiz",
    explain: "Explain it",
    mindmap: "Build mind map",
  }[mode]

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          AI study tools
        </h1>
        <p className="text-sm text-muted-foreground">
          Turn your notes into flashcards, quizzes, explainers, and mind maps.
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
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => {
              const Icon = m.icon
              return (
                <Button
                  key={m.key}
                  type="button"
                  variant={mode === m.key ? "default" : "secondary"}
                  size="sm"
                  onClick={() => setMode(m.key)}
                >
                  <Icon className="h-4 w-4" /> {m.label}
                </Button>
              )
            })}
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              needsNotes
                ? "Paste your notes or any text here…"
                : "Type a topic (e.g. “Newton's laws”) or paste notes…"
            }
            rows={needsNotes ? 7 : 4}
            className={fieldClass}
          />

          {needsNotes ? (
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
          ) : null}

          {mode === "explain" ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Level:
              </span>
              {(["beginner", "advanced"] as const).map((l) => (
                <Button
                  key={l}
                  type="button"
                  size="sm"
                  variant={level === l ? "default" : "secondary"}
                  onClick={() => setLevel(l)}
                  className="capitalize"
                >
                  {l}
                </Button>
              ))}
            </div>
          ) : null}

          <Button onClick={onGenerate} disabled={pending}>
            <Sparkles className="h-4 w-4" />
            {pending ? "Generating…" : generateLabel}
          </Button>
        </CardContent>
      </Card>

      {/* Inline results (explainer / mind map) */}
      {showsResultInline && pending ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : null}
      {explanation ? <ExplanationView data={explanation} /> : null}
      {mindMapData ? <MindMapView data={mindMapData} /> : null}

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
