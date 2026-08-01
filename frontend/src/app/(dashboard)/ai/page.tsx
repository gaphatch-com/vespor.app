"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { BrainCircuit, Layers, ListChecks, Sparkles, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { SectionEyebrow } from "@/components/dashboard/section-eyebrow"
import { ExplanationView } from "@/components/ai/explanation-view"
import { MindMapView } from "@/components/ai/mindmap-view"
import { isQuotaError, UpgradeCta } from "@/components/ai/upgrade-cta"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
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

/**
 * User-visible deck/quiz names (spec §6 last bullet). Verified against the
 * create APIs: flashcards accept `deckTitle` (≤200 chars, optional) so the
 * name is stored; the quiz API accepts no title, so its display name is
 * derived here and carried in the URL — no API change either way.
 */
function deriveName(
  kind: "flashcards" | "quiz",
  subjectName: string | undefined,
  source: string
) {
  if (subjectName)
    return kind === "flashcards"
      ? `${subjectName} flashcards`
      : `${subjectName} quiz`
  const stem = source.trim().split(/\s+/).slice(0, 5).join(" ")
  if (!stem) return kind === "flashcards" ? "Flashcards" : "Quiz"
  return stem.length > 48 ? `${stem.slice(0, 47)}…` : stem
}

export default function AiToolsPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const { user } = useUser()
  const { data: usage } = useAiUsage()
  const { data: subjects } = useSubjects()
  const decks = useDecks()
  const genCards = useGenerateFlashcards()
  const genQuiz = useGenerateQuiz()
  const explain = useExplain()
  const mindmap = useMindMap()

  const [expandedMode, setExpandedMode] = useState<Mode | null>(null)
  const [text, setText] = useState("")
  const [deckTitle, setDeckTitle] = useState("")
  const [count, setCount] = useState(10)
  const [subjectId, setSubjectId] = useState("")
  const [level, setLevel] = useState<"beginner" | "advanced">("beginner")
  const [explanation, setExplanation] = useState<Explanation | null>(null)
  const [mindMapData, setMindMapData] = useState<MindMap | null>(null)
  // Set when a generate call comes back 429 upgradeRequired — the CTA renders
  // instead of a silent drop (spec §6).
  const [quotaHit, setQuotaHit] = useState(false)

  const pending =
    genCards.isPending ||
    genQuiz.isPending ||
    explain.isPending ||
    mindmap.isPending

  const dailyLimit = usage?.limit ?? 3
  const outOfQuota = Boolean(
    usage && !usage.pro && usage.limit !== null && usage.used >= usage.limit
  )
  const showUpgrade = quotaHit || outOfQuota

  const needsNotes = expandedMode === "flashcards" || expandedMode === "quiz"
  const showsResultInline =
    expandedMode === "explain" || expandedMode === "mindmap"

  function toggleMode(key: Mode) {
    setExpandedMode((current) => (current === key ? null : key))
  }

  // Entry-question layout (spec: the page's job is to answer "which tool for
  // what I'm holding", not present four equal buttons). MODES is already
  // ordered notes-first: flashcards, quiz sit under "notes you already
  // have"; explain, mindmap sit under "a topic you don't get yet". `lead`
  // gives the first tool per zone a heavier tile — the zone's default
  // answer — while the second stays a compact one-liner underneath.
  //
  // The tile stays put in its zone even once picked (just highlighted) —
  // the actual workspace opens full-width below both zones, not squeezed
  // into a half-width column, so a generated mind map or explanation gets
  // the room it needs.
  function renderTile(m: (typeof MODES)[number], lead: boolean) {
    const Icon = m.icon
    const isOpen = expandedMode === m.key

    return (
      <button
        key={m.key}
        type="button"
        onClick={() => toggleMode(m.key)}
        aria-pressed={isOpen}
        className={cn(
          "panel group flex gap-3 rounded-xl text-left transition-all duration-150 hover:-translate-y-px hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0",
          lead ? "items-start p-5" : "items-center p-4",
          isOpen && "border-primary/40 bg-primary/[0.04]"
        )}
      >
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary",
            lead ? "h-10 w-10" : "h-8 w-8"
          )}
        >
          <Icon className={lead ? "h-5 w-5" : "h-4 w-4"} />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-foreground",
              lead ? "text-sm font-semibold" : "text-sm font-medium"
            )}
          >
            {m.label}
          </span>
          <span
            className={cn(
              "mt-0.5 block text-xs text-muted-foreground",
              !lead && "truncate"
            )}
          >
            {m.description}
          </span>
        </span>
      </button>
    )
  }

  function renderWorkspace() {
    const m = MODES.find((mode) => mode.key === expandedMode)
    if (!m) return null
    const Icon = m.icon
    const modeNeedsNotes = m.key === "flashcards" || m.key === "quiz"
    const modePending =
      (m.key === "flashcards" && genCards.isPending) ||
      (m.key === "quiz" && genQuiz.isPending) ||
      (m.key === "explain" && explain.isPending) ||
      (m.key === "mindmap" && mindmap.isPending)

    return (
      <Panel
        title={m.label}
        headerRight={
          <button
            type="button"
            onClick={() => toggleMode(m.key)}
            aria-label="Collapse"
            className="text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" />
          </button>
        }
        bodyClassName="flex flex-col gap-4"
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

        {m.key === "flashcards" ? (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="deck-title"
              className="text-xs font-medium text-muted-foreground"
            >
              Deck name (optional)
            </label>
            <Input
              id="deck-title"
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              placeholder="e.g. Thermo unit 2"
              maxLength={200}
            />
          </div>
        ) : null}

        {modeNeedsNotes ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {m.key === "flashcards" ? "Cards" : "Questions"}: {count}
              </label>
              <Slider
                min={3}
                max={m.key === "flashcards" ? 20 : 15}
                step={1}
                value={[Math.min(count, m.key === "flashcards" ? 20 : 15)]}
                onValueChange={([v]) => setCount(v)}
                aria-label={
                  m.key === "flashcards"
                    ? "Number of cards"
                    : "Number of questions"
                }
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

        <Button onClick={onGenerate} disabled={pending || outOfQuota}>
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
    const subjectName = (subjects ?? []).find((s) => s.id === subjectId)?.name
    try {
      if (expandedMode === "flashcards") {
        const { deckId } = await genCards.mutateAsync({
          sourceText: text,
          deckTitle: (
            deckTitle.trim() || deriveName("flashcards", subjectName, text)
          ).slice(0, 200),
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
        const name = deriveName("quiz", subjectName, text)
        router.push(`/ai/quiz/${sessionId}?name=${encodeURIComponent(name)}`)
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
      if (isQuotaError(e)) {
        setQuotaHit(true)
        // The server just counted us out — refresh the meter to 3/3.
        void qc.invalidateQueries({ queryKey: ["ai-usage", user?.id] })
      } else {
        toast.error(e instanceof Error ? e.message : "Generation failed")
      }
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · AI"
        title="Study"
        accent="smarter"
        subtitle="Turn your notes into flashcards, quizzes, explainers, and mind maps."
        actions={
          usage?.pro ? (
            <span className="readout text-xs font-medium text-muted-foreground">
              Pro — unlimited
            </span>
          ) : null
        }
      />

      {/* Usage meter — free plan only */}
      {usage && !usage.pro ? (
        <div className="panel flex flex-col gap-3 rounded-xl px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/80">
              Daily generations
            </p>
            <p className="readout text-sm font-semibold text-foreground">
              {usage.used}
              <span className="font-medium text-muted-foreground">
                {" "}
                / {dailyLimit}
              </span>
            </p>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={dailyLimit}
            aria-valuenow={Math.min(usage.used, dailyLimit)}
            aria-label="AI generations used today"
          >
            {/* Motion timing goes through arbitrary CSS properties here: the
                shorthand duration/ease utilities match both the transition and
                animation plugins, which Tailwind warns about on every build.
                (Careful writing that shorthand even in a comment — the class
                scanner reads comments too, and warns about them.) */}
            <div
              className="h-full rounded-full bg-primary transition-[width] [transition-duration:var(--dur-base)] [transition-timing-function:var(--ease-out)]"
              style={{
                width: `${Math.min(100, (usage.used / dailyLimit) * 100)}%`,
              }}
            />
          </div>
        </div>
      ) : null}

      {showUpgrade ? <UpgradeCta /> : null}

      {/* Tools — the entry question isn't "which of four tools" but "what am
          I holding right now": notes I already wrote, or a topic I don't
          get yet. Two zones ask that directly; the lead tile in each is the
          zone's default answer, the second a lighter alternative. */}
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-3">
          <SectionEyebrow>Notes you already have</SectionEyebrow>
          <div className="flex flex-col gap-4">
            {renderTile(MODES[0], true)}
            {renderTile(MODES[1], false)}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <SectionEyebrow>A topic you don&apos;t get yet</SectionEyebrow>
          <div className="flex flex-col gap-4">
            {renderTile(MODES[2], true)}
            {renderTile(MODES[3], false)}
          </div>
        </div>
      </div>

      {expandedMode ? renderWorkspace() : null}

      {/* Decks — four states */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-foreground">
            Your flashcard decks
          </h2>
          {decks.data && decks.data.length > 0 ? (
            <span className="text-xs text-muted-foreground">
              {decks.data.length} total
            </span>
          ) : null}
        </div>
        {decks.isPending ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-5/6 rounded-lg" />
          </div>
        ) : decks.isError || decks.degraded ? (
          <ErrorCard onRetry={() => void decks.refetch()} />
        ) : !decks.data || decks.data.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No decks yet"
            description="Generate your first deck from any paragraph of notes."
            action={{
              label: "Make flashcards",
              onClick: () => setExpandedMode("flashcards"),
            }}
          />
        ) : (
          <div className="panel overflow-hidden rounded-xl">
            <ul className="divide-y divide-border">
              {decks.data.map((d) => (
                <li key={d.id}>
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
          </div>
        )}
      </section>
    </div>
  )
}
