"use client"

import { Flame } from "lucide-react"
import type { RankedEntrant } from "@/features/friends/streak-compare"

/**
 * One leaderboard row. The point of a leaderboard is relative standing, and
 * the old row only ever *described* it ("+8 ahead") — the reader did the
 * comparison in their head. Here the bar carries the comparison and the text
 * confirms it.
 *
 * Colour is deliberately quiet: your own bar is the only one in primary. A
 * leaderboard of study streaks tinting friends red for being ahead of you
 * would be a hostile thing to look at every morning.
 */
export function StreakRow({
  entrant,
  max,
  isRival,
}: {
  entrant: RankedEntrant
  max: number
  isRival: boolean
}) {
  const width = max > 0 ? Math.max(2, Math.round((entrant.streak / max) * 100)) : 2

  return (
    <div
      className={`flex flex-col gap-1.5 rounded-lg px-3 py-2.5 ${
        entrant.isMe ? "bg-primary/6" : "hover:bg-muted/60"
      }`}
    >
      <div className="flex items-center gap-3 text-sm">
        <span className="w-5 shrink-0 text-center font-display text-xs font-semibold tabular-nums text-muted-foreground">
          {entrant.rank}
        </span>
        <span
          className={`min-w-0 flex-1 truncate ${
            entrant.isMe ? "font-semibold text-foreground" : "text-foreground"
          }`}
        >
          {entrant.name}
          {isRival ? (
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              closest to overtake
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-1 font-display text-sm font-semibold tabular-nums text-foreground">
          <Flame aria-hidden className="h-3.5 w-3.5 text-warning" />
          {entrant.streak}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="w-5 shrink-0" />
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
          role="img"
          aria-label={`${entrant.streak} day streak`}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-400 ${
              entrant.isMe ? "bg-primary" : "bg-muted-foreground/35"
            }`}
            style={{ width: `${width}%` }}
          />
        </div>
        <span className="w-20 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
          {entrant.isMe
            ? "you"
            : entrant.deltaVsMe === 0
              ? "level"
              : entrant.deltaVsMe > 0
                ? `${entrant.deltaVsMe} ahead`
                : `${Math.abs(entrant.deltaVsMe)} behind`}
        </span>
      </div>
    </div>
  )
}
