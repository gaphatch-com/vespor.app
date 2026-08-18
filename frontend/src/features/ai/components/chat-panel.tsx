"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowUp, Plus, Sparkles, Square } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { StatusLamp } from "@/components/control/status-lamp"
import {
  ActionConfirm,
  type ProposedAction,
} from "@/features/ai/components/action-confirm"
import { UpgradeCta } from "@/features/ai/components/upgrade-cta"
import { cn } from "@/lib/utils"

type Msg = { role: "user" | "assistant"; content: string }

// Only spend a second (non-streaming) AI call on messages that read like a
// create request — plain questions never hit the intent endpoint.
const CREATE_INTENT =
  /\b(add|create|new|make|remind|schedule|set\s?up|jot|note\s?down|track|put|log)\b/i

const SUGGESTIONS = [
  "Explain the difference between TCP and UDP simply",
  "Give me 5 practice questions on thermodynamics",
  "Summarize the causes of World War I",
  "Make me a 7-day revision plan for exams",
]

export interface ChatPanelProps {
  /** Hub-card mode: hide the page header and cap the panel height so the
      thread scrolls inside the card instead of growing the hub. */
  compact?: boolean
}

/**
 * The Ask Vespor chat, shared by /ai/chat (full page) and the Life hub card.
 * Owns all chat state — messages, streaming, intent detection, abort — and
 * renders its own error handling, so a failed chat call never blanks the
 * page (or hub) around it.
 */
export function ChatPanel({ compact = false }: ChatPanelProps) {
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState("")
  const [streaming, setStreaming] = useState(false)
  const [pendingAction, setPendingAction] = useState<ProposedAction | null>(
    null
  )
  // 429 upgradeRequired from the chat route — renders the upgrade CTA in
  // place of a reply instead of being silently dropped (spec §6).
  const [upgradeRequired, setUpgradeRequired] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  // Monotonic token identifying the latest send. A detection call carries the
  // token of the send that spawned it and only applies its result if that's
  // still the current turn — so a superseded/cleared conversation can't pop a
  // stale "create" card.
  const sendTokenRef = useRef(0)

  // Ask the intent endpoint whether the message is a create request. Silent by
  // design — a detection miss must never disrupt the chat reply itself.
  async function detectAction(message: string, history: Msg[], token: number) {
    try {
      const context = history
        .slice(-6, -1)
        .map((m) => `${m.role}: ${m.content}`)
        .join("\n")
        .slice(0, 4000)
      const res = await fetch("/api/ai/chat/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, context: context || undefined }),
      })
      if (!res.ok) return
      const j = (await res.json()) as { action: ProposedAction | null }
      if (j.action && sendTokenRef.current === token) setPendingAction(j.action)
    } catch {
      // ignore — intent detection is best-effort
    }
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [messages])

  async function send(text: string) {
    const content = text.trim()
    if (!content || streaming) return
    setInput("")
    setPendingAction(null)
    const token = ++sendTokenRef.current

    const next: Msg[] = [...messages, { role: "user", content }]
    setMessages([...next, { role: "assistant", content: "" }])
    setStreaming(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
        signal: controller.signal,
      })

      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => ({}))) as {
          error?: string
          upgradeRequired?: boolean
        }
        if (j.upgradeRequired) {
          // Quota hit: drop the empty assistant bubble and let the CTA
          // (rendered in the message column) do the talking — no toast.
          setUpgradeRequired(true)
          setMessages(next)
          return
        }
        throw new Error(j.error || "Something went wrong.")
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        setMessages((prev) => {
          const copy = [...prev]
          const last = copy[copy.length - 1]
          copy[copy.length - 1] = { ...last, content: last.content + chunk }
          return copy
        })
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") {
        // user stopped — keep whatever streamed so far
      } else {
        toast.error(e instanceof Error ? e.message : "Chat failed")
        // drop the empty assistant bubble on hard error
        setMessages((prev) => {
          const last = prev[prev.length - 1]
          if (last?.role === "assistant" && last.content === "")
            return prev.slice(0, -1)
          return prev
        })
      }
    } finally {
      setStreaming(false)
      abortRef.current = null
      // Fire intent detection AFTER unlocking the composer (don't block the
      // reply on it), keyword-gated to save an AI call. The token guard drops
      // its result if the turn was superseded before it returns.
      if (!controller.signal.aborted && CREATE_INTENT.test(content)) {
        void detectAction(content, next, token)
      }
    }
  }

  function stop() {
    abortRef.current?.abort()
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  const empty = messages.length === 0

  return (
    <>
      {!compact ? (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-[18px] w-[18px]" />
            </span>
            <h1 className="font-display text-lg font-semibold text-foreground">
              Ask Vespor
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <StatusLamp
              tone={streaming ? "live" : "idle"}
              label={streaming ? "Streaming" : "Ready"}
            />
            {!empty ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  stop()
                  setMessages([])
                  setPendingAction(null)
                  // Invalidate any in-flight detection from the cleared thread.
                  sendTokenRef.current++
                }}
              >
                <Plus className="h-4 w-4" /> New chat
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Chat body */}
      <div
        className={cn(
          "panel relative flex flex-1 flex-col overflow-hidden rounded-xl",
          compact && "max-h-96"
        )}
      >
        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-5">
          {empty ? (
            <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  How can I help you study?
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Ask anything — concepts, summaries, practice questions, plans.
                </p>
              </div>
              <div className="grid w-full max-w-xl gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-lg border border-border bg-card/60 p-3 text-left text-sm text-foreground transition-colors duration-150 hover:border-primary/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5 pb-4">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="flex justify-end">
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-xl bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                      {m.content}
                    </div>
                  </div>
                ) : (
                  <div key={i} className="flex gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {m.content || (
                        <span className="inline-flex gap-1">
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s] motion-reduce:animate-none" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s] motion-reduce:animate-none" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground motion-reduce:animate-none" />
                        </span>
                      )}
                    </div>
                  </div>
                )
              )}
              {pendingAction ? (
                <div className="flex gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <ActionConfirm
                    action={pendingAction}
                    onDone={() => setPendingAction(null)}
                  />
                </div>
              ) : null}
              {upgradeRequired ? (
                <UpgradeCta body="Free includes 25 chat messages a day. Student Pro removes the cap." />
              ) : null}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-border p-3">
          <div className="flex items-end gap-2 rounded-xl border border-border bg-surface/70 p-2 transition-shadow duration-150 focus-within:ring-2 focus-within:ring-primary/30">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Ask Vespor anything…"
              rows={1}
              className="max-h-40 min-h-0 flex-1 resize-none border-0 bg-transparent px-2 py-1.5 text-sm shadow-none outline-hidden focus-visible:ring-0"
            />
            {streaming ? (
              <Button
                size="icon"
                variant="secondary"
                onClick={stop}
                aria-label="Stop"
              >
                <Square className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                size="icon"
                onClick={() => send(input)}
                disabled={!input.trim()}
                aria-label="Send"
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            )}
          </div>
          <p className="pt-1.5 text-center text-xs text-muted-foreground">
            Vespor can make mistakes — double-check important facts.
          </p>
        </div>
      </div>
    </>
  )
}
