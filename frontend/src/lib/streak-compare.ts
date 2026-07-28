// Pure helpers for the friend streak comparison leaderboard (FEAT-111). No
// I/O — takes plain streak data in, returns ranked/annotated rows out.

export type StreakEntrant = {
  id: string
  name: string
  streak: number
}

export type RankedEntrant = StreakEntrant & {
  rank: number
  /** streak minus the current user's streak — positive means they're ahead. */
  deltaVsMe: number
  isMe: boolean
}

/** Ranks entrants by streak descending (ties share a rank, standard
 * competition ranking: 1, 2, 2, 4 — not 1, 2, 2, 3). */
export function rankByStreak(
  entrants: StreakEntrant[],
  meId: string
): RankedEntrant[] {
  const me = entrants.find((e) => e.id === meId)
  const meStreak = me?.streak ?? 0

  const sorted = [...entrants].sort((a, b) => b.streak - a.streak)
  const ranked: RankedEntrant[] = []
  let lastStreak: number | null = null
  let lastRank = 0
  sorted.forEach((e, i) => {
    const rank = e.streak === lastStreak ? lastRank : i + 1
    lastStreak = e.streak
    lastRank = rank
    ranked.push({
      ...e,
      rank,
      deltaVsMe: e.streak - meStreak,
      isMe: e.id === meId,
    })
  })
  return ranked
}

/** The friend closest to overtaking "me" — smallest positive streak gap
 * above mine. Null if no one is ahead (or there are no friends). */
export function closestRival(
  ranked: RankedEntrant[]
): RankedEntrant | null {
  const ahead = ranked.filter((e) => !e.isMe && e.deltaVsMe > 0)
  if (ahead.length === 0) return null
  return ahead.reduce((closest, e) =>
    e.deltaVsMe < closest.deltaVsMe ? e : closest
  )
}
