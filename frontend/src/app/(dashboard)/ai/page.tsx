"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { BrainCircuit, Layers, ListChecks, Sparkles, X } from "lucide-react"
import { toast } from "sonner"
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { NotchCard } from "@/components/ui/notch-card"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { ExplanationView } from "@/components/ai/explanation-view"
import { MindMapView } from "@/components/ai/mindmap-view"
import { useSubjects } from "@/hooks/use-subjects"
import { cn } from "@/lib/utils"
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

const MODES: {
  key: Mode
  label: string
  description: string
  icon: typeof Layers
  generateLabel: string
}[] = [
  {
    key: "flashcards",
    label: "Flashcards",
    description: "Turn your notes into spaced-repetition flashcards.",
    icon: Layers,
    generateLabel: "Generate flashcards",
  },
  {
    key: "quiz",
    label: "Quiz",
    description: "Generate a multiple-choice quiz from your notes.",
    icon: ListChecks,
    generateLabel: "Generate quiz",
  },
  {
    key: "explain",
    label: "Explainer",
    description: "Get a clear, leveled explanation of any topic.",
    icon: Sparkles,
    generateLabel: "Explain it",
  },
  {
    key: "mindmap",
    label: "Mind map",
    description: "Visualize a topic as a branching mind map.",
    icon: BrainCircuit,
    generateLabel: "Build mind map",
  },
]

export default function AiToolsPage() {
  const router = useRouter()
  const { data: usage } = useAiUsage()
  const { data: subjects } = useSubjects()
  const { data: decks, isLoading: decksLoading } = useDecks()
  const genCards = useGenerateFlashcards()
  const genQuiz = useGenerateQuiz()
  const explain = useExplain()
  const mindmap = useMindMap()

  const [expandedMode, setExpandedMode] = useState<Mode | null>(null)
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

  const needsNotes = expandedMode === "flashcards" || expandedMode === "quiz"
  const showsResultInline =
    expandedMode === "explain" || expandedMode === "mindmap"

  function toggleMode(key: Mode) {
    setExpandedMode((current) => (current === key ? null : key))
  }

  async function onGenerate() {
    if (!expandedMode) return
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
      if (expandedMode === "flashcards") {
        const { deckId } = await genCards.mutateAsync({
          sourceText: text,
          cardCount: count,
          subjectId: subjectId || null,
        })
        router.push(`/ai/flashcards/${deckId}`)
      } else if (expandedMode === "quiz") {
        const { sessionId } = await genQuiz.mutateAsync({
          sourceText: text,
          questionCount: Math.min(count, 15),
          subjectId: subjectId || null,
        })
        router.push(`/ai/quiz/${sessionId}`)
      } else if (expandedMode === "explain") {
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

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader
        eyebrow="Study tools"
        title="AI study tools"
        subtitle="Turn your notes into flashcards, quizzes, explainers, and mind maps."
      />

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

      {/* Entry-point cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {MODES.map((m) => {
          const Icon = m.icon
          const isOpen = expandedMode === m.key
          const modeNeedsNotes = m.key === "flashcards" || m.key === "quiz"
          const modePending =
            isOpen &&
            ((m.key === "flashcards" && genCards.isPending) ||
              (m.key === "quiz" && genQuiz.isPending) ||
              (m.key === "explain" && explain.isPending) ||
              (m.key === "mindmap" && mindmap.isPending))

          return (
            <NotchCard
              key={m.key}
              className={cn(
                "warm-shadow flex flex-col",
                isOpen && "sm:col-span-2"
              )}
            >
              <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{m.label}</CardTitle>
                    <CardDescription className="mt-1">
                      {m.description}
                    </CardDescription>
                  </div>
                </div>
                {isOpen ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleMode(m.key)}
                    aria-label="Collapse"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                ) : null}
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                {isOpen ? (
                  <>
                    <Textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder={
                        modeNeedsNotes
                          ? "Paste your notes or any text here…"
                          : "Type a topic (e.g. “Newton's laws”) or paste notes…"
                      }
                      rows={modeNeedsNotes ? 7 : 4}
                    />

                    {modeNeedsNotes ? (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs font-medium text-muted-foreground">
                            {m.key === "flashcards" ? "Cards" : "Questions"}:{" "}
                            {count}
                          </label>
                          <input
                            type="range"
                            min={3}
                            max={m.key === "flashcards" ? 20 : 15}
                            value={Math.min(
                              count,
                              m.key === "flashcards" ? 20 : 15
                            )}
                            onChange={(e) => setCount(Number(e.target.value))}
                            className="accent-primary"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs font-medium text-muted-foreground">
                            Subject (optional)
                          </label>
                          <Select
                            value={subjectId || "none"}
                            onValueChange={(v) =>
                              setSubjectId(v === "none" ? "" : v)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="None" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              {(subjects ?? []).map((s) => (
                                <SelectItem key={s.id} value={s.id}>
                                  {s.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    ) : null}

                    {m.key === "explain" ? (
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
                      {modePending ? "Generating…" : m.generateLabel}
                    </Button>

                    {showsResultInline && modePending ? (
                      <Skeleton className="h-64 w-full rounded-2xl" />
                    ) : null}
                    {m.key === "explain" && explanation ? (
                      <ExplanationView data={explanation} />
                    ) : null}
                    {m.key === "mindmap" && mindMapData ? (
                      <MindMapView data={mindMapData} />
                    ) : null}
                  </>
                ) : (
                  <Button
                    variant="secondary"
                    className="mt-auto self-start"
                    onClick={() => toggleMode(m.key)}
                  >
                    <Sparkles className="h-4 w-4" /> Generate
                  </Button>
                )}
              </CardContent>
            </NotchCard>
          )
        })}
      </div>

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
              <NotchCard
                key={d.id}
                size="sm"
                className="warm-shadow pressable cursor-pointer p-4 transition hover:border-primary/40"
                onClick={() => router.push(`/ai/flashcards/${d.id}`)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">{d.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {d.cardCount} cards
                    </p>
                  </div>
                  <Layers className="h-5 w-5 text-muted-foreground" />
                </div>
              </NotchCard>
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
