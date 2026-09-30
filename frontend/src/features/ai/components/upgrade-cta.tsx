"use client"

import Link from "next/link"
import { Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useUser } from "@/hooks/use-user"
import { cn } from "@/lib/utils"

/**
 * Exact mirror of the daily-cap 429 body every generate route returns
 * (verified in app/api/ai/{flashcards,quiz}/generate, explain, mindmap):
 *
 *   { error: "You've used your 3 free AI generations today.",
 *     upgradeRequired: true }            // status 429
 *
 * The mutation hooks in use-ai.ts (Plan-01-owned, frozen) rethrow only the
 * `error` string, so call sites re-detect the quota case by matching it.
 * If the server copy ever changes, update this constant in the same commit.
 */
export const AI_QUOTA_MESSAGE = "You've used your 3 free AI generations today."

export function isQuotaError(e: unknown): boolean {
  return e instanceof Error && e.message === AI_QUOTA_MESSAGE
}

/**
 * The 429 upgradeRequired surface (spec §6): a warm invitation, not a dead
 * end. Links to /settings, where the plan section lives. DEC-027: the Button
 * default variant pairs bg-primary with near-black primary-foreground ink.
 *
 * While Pro can't be bought (`paymentsAvailable === false`, DEC-054) the button
 * becomes a "coming soon" note — the cap resets tomorrow, so it's still not a
 * dead end.
 */
export function UpgradeCta({
  body,
  className,
}: {
  body?: string
  className?: string
}) {
  const { data: user } = useUser()
  const canBuy = user?.paymentsAvailable !== false

  return (
    <div
      className={cn(
        "panel flex flex-col items-start gap-3 rounded-xl border-primary/30 p-5 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary">
          <Sparkles aria-hidden className="h-[18px] w-[18px]" />
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">
            You&apos;re out of free generations today
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {body ??
              "Free includes 3 AI generations a day. Student Pro removes the cap."}
          </p>
        </div>
      </div>
      {canBuy ? (
        <Button asChild size="sm" className="shrink-0">
          <Link href="/settings">Upgrade to Pro</Link>
        </Button>
      ) : (
        <p className="shrink-0 text-xs font-medium text-muted-foreground">
          Student Pro is coming soon · resets tomorrow
        </p>
      )}
    </div>
  )
}
