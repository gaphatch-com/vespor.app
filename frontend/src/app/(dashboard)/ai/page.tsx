"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { BrainCircuit, Layers, ListChecks, Sparkles, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { PageHeader } from "@/components/layout/page-header"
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

  const quotaLabel = usage
    ? usage.pro
      ? "Pro — unlimited"
      : `${usage.used} of ${usage.limit ?? 3} today`
    : "—"

  return (
    <div className="cr-boot mx-auto flex max-w-5xl flex-col gap-6">
      {/* Header */}
      <PageHeader
        title="AI study tools"
        subtitle="Turn your notes into flashcards, quizzes, explainers, and mind maps."
        action={
          usage ? (
            <StatusLamp tone={usage.pro ? "live" : "idle"} label={quotaLabel} />
          ) : null
        }
      />

      {/* Quota — free plan only */}
      {usage && !usage.pro ? (
        <div className="panel flex items-center justify-between rounded-xl px-4 py-3.5">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Daily quota
            </p>
            <p className="readout mt-1 font-display text-2xl font-semibold text-foreground">
              {usage.used}
              <span className="text-base font-medium text-muted-foreground">
                {" "}
                / {usage.limit ?? 3}
              </span>
            </p>
          </div>
          {usage.used >= (usage.limit ?? 3) ? (
            <p className="max-w-[14rem] text-right text-xs text-muted-foreground">
              Come back tomorrow or upgrade to Pro.
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Tools */}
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

          if (!isOpen) {
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => toggleMode(m.key)}
                className="panel group flex items-start gap-3 rounded-xl p-5 text-left transition-all duration-150 hover:-translate-y-px hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {m.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {m.description}
                  </span>
                </span>
              </button>
            )
          }

          return (
            <Panel
              key={m.key}
              title={m.label}
              headerRight={
                <button
                  type="button"
                  onClick={() => toggleMode(m.key)}
                  aria-label="Collapse"
                  className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" />
                </button>
              }
              className={cn("flex flex-col", "sm:col-span-2")}
              bodyClassName="flex flex-1 flex-col gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <p className="text-sm text-muted-foreground">{m.description}</p>
              </div>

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
                      {m.key === "flashcards" ? "Cards" : "Questions"}: {count}
                    </label>
                    <input
                      type="range"
                      min={3}
                      max={m.key === "flashcards" ? 20 : 15}
                      value={Math.min(count, m.key === "flashcards" ? 20 : 15)}
                      onChange={(e) => setCount(Number(e.target.value))}
                      className="vespor-range h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Subject (optional)
                    </label>
                    <Select
                      value={subjectId || "none"}
                      onValueChange={(v) => setSubjectId(v === "none" ? "" : v)}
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
                    Level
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
                <Skeleton className="h-64 w-full rounded-xl" />
              ) : null}
              {m.key === "explain" && explanation ? (
                <ExplanationView data={explanation} />
              ) : null}
              {m.key === "mindmap" && mindMapData ? (
                <MindMapView data={mindMapData} />
              ) : null}
            </Panel>
          )
        })}
      </div>

      {/* Recent decks */}
      <Panel
        title="Your flashcard decks"
        bodyClassName="p-0"
        headerRight={
          decks && decks.length > 0 ? (
            <span className="text-xs text-muted-foreground">
              {decks.length} total
            </span>
          ) : undefined
        }
      >
        {decksLoading ? (
          <div className="flex flex-col gap-3 p-4">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-5/6" />
          </div>
        ) : decks && decks.length > 0 ? (
          <ul className="divide-y divide-border">
            {decks.map((d) => (
              <li key={d.id}>
                {/* A clickable <li> is invisible to keyboards and screen
                    readers — the row is a real link. */}
                <Link
                  href={`/ai/flashcards/${d.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {d.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {d.cardCount} cards
                    </p>
                  </div>
                  <Layers className="h-5 w-5 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            No decks yet — generate your first above.
          </p>
        )}
      </Panel>
    </div>
  )
}
