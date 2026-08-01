/**
 * Score for the showcase board.
 *
 * Hacker News' gravity formula: score decays with age so a post cannot sit at
 * the top forever on an early burst of votes, and a new post with a couple of
 * genuine votes can still surface. Stored on ForumPost.score and recomputed on
 * every vote, so the board stays one indexed query rather than an in-memory
 * sort over everything.
 *
 * The stored value goes stale between votes — a post nobody touches keeps the
 * score from its last vote while its true decayed score keeps falling. That is
 * deliberate: relative order within a quiet period barely moves, and the
 * alternative is either a cron rewriting every row or ordering in application
 * memory. Revisit if the board ever gets big enough for the drift to show.
 */
const GRAVITY = 1.8

export function computeScore(votes: number, createdAt: Date, now = new Date()) {
  const ageHours = Math.max(0, (now.getTime() - createdAt.getTime()) / 3_600_000)
  // votes can go negative; keep the sign so downvoted posts sink rather than
  // wrapping back up through the power function.
  const magnitude = Math.abs(votes) ** 0.8
  const signed = votes < 0 ? -magnitude : magnitude
  return signed / (ageHours + 2) ** GRAVITY
}
