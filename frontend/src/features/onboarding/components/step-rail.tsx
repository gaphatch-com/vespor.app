"use client"

import { Check } from "lucide-react"
import { STEPS, TOTAL_STEPS } from "@/features/onboarding/components/onboarding-draft"
import { motion, motionSafe, tBase, useReducedMotion } from "@/lib/motion/motion"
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
 * forward would skip validation. The current-step highlight is a shared
 * layout element (`layoutId`) so it glides between rows instead of popping —
 * one throughline in the wizard's 9 disconnected-feeling screens.
 */
export function StepRail({ current, maxReached, onJump }: StepRailProps) {
  const reduce = useReducedMotion()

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
                "relative flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                isCurrent
                  ? "font-semibold text-primary"
                  : reachable
                    ? "text-foreground hover:bg-muted"
                    : "cursor-not-allowed text-muted-foreground/60"
              )}
            >
              {isCurrent ? (
                <motion.span
                  aria-hidden
                  layoutId={motionSafe(reduce, "onboarding-rail-active")}
                  transition={tBase}
                  className="absolute inset-0 rounded-lg bg-primary/10"
                />
              ) : null}
              <span
                className={cn(
                  "relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                  isCurrent
                    ? "border-primary text-primary"
                    : done
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground"
                )}
              >
                {done ? <Check className="h-3 w-3" aria-hidden /> : i + 1}
              </span>
              <span className="relative min-w-0 flex-1 truncate">
                {s.label}
              </span>
              {s.optional && !done && !isCurrent ? (
                <span className="relative text-[10px] uppercase tracking-wide text-muted-foreground/70">
                  opt
                </span>
              ) : null}
            </button>
          )
        })}
      </nav>

      {/* Mobile strip — the old progress bar, now tappable */}
      <div className="flex flex-col gap-1.5 md:hidden">
        <p className="label-mono" aria-live="polite">
          Step {current + 1} of {TOTAL_STEPS} · {STEPS[current].label}
        </p>
        <nav aria-label="Setup steps" className="flex items-center gap-1.5">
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
      </div>
    </>
  )
}
