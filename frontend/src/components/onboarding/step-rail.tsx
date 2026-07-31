"use client"

import { Check } from "lucide-react"
import { STEPS } from "@/components/onboarding/onboarding-draft"
import { cn } from "@/lib/utils"

interface StepRailProps {
  current: number
  maxReached: number
  onJump: (step: number) => void
}

/**
 * The wizard's map: every step named, every visited step one tap away.
 * Desktop renders a vertical rail beside the card; mobile renders a compact
 * tappable strip above it. Steps beyond `maxReached` stay locked — jumping
 * forward would skip validation.
 */
export function StepRail({ current, maxReached, onJump }: StepRailProps) {
  return (
    <>
      {/* Desktop rail */}
      <nav
        aria-label="Setup steps"
        className="hidden w-44 shrink-0 flex-col gap-0.5 md:flex"
      >
        {STEPS.map((s, i) => {
          const isCurrent = i === current
          const reachable = i <= maxReached
          const done = reachable && i < current
          return (
            <button
              key={s.id}
              type="button"
              disabled={!reachable || isCurrent}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => onJump(i)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                isCurrent
                  ? "bg-primary/10 font-semibold text-primary"
                  : reachable
                    ? "text-foreground hover:bg-muted"
                    : "cursor-not-allowed text-muted-foreground/60"
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                  isCurrent
                    ? "border-primary text-primary"
                    : done
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground"
                )}
              >
                {done ? <Check className="h-3 w-3" aria-hidden /> : i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate">{s.label}</span>
              {s.optional && !done && !isCurrent ? (
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
                  opt
                </span>
              ) : null}
            </button>
          )
        })}
      </nav>

      {/* Mobile strip — the old progress bar, now tappable */}
      <nav
        aria-label="Setup steps"
        className="flex items-center gap-1.5 md:hidden"
      >
        {STEPS.map((s, i) => {
          const isCurrent = i === current
          const reachable = i <= maxReached
          return (
            <button
              key={s.id}
              type="button"
              disabled={!reachable || isCurrent}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Step ${i + 1}: ${s.label}`}
              onClick={() => onJump(i)}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                isCurrent
                  ? "bg-primary"
                  : reachable
                    ? "bg-primary/40"
                    : "bg-muted"
              )}
            />
          )
        })}
      </nav>
    </>
  )
}
