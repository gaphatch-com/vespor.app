// SM-2 spaced-repetition scheduling — same algorithm Anki's default scheduler
// is based on. Pure function so it's easy to unit-reason about and reuse
// from any route without touching Prisma.

export interface SrsState {
  intervalDays: number
  ease: number
  reps: number
}

export interface SrsResult extends SrsState {
  dueDate: Date
}

// grade is the SM-2 quality of recall, 0-5 (0 = total blackout, 5 = perfect).
// < 3 is a "lapse": the card is reset into relearning with a short interval.
// >= 3 advances the normal review schedule and grows the ease factor.
export function scheduleSm2(
  prev: SrsState,
  grade: number,
  now: Date = new Date()
): SrsResult {
  let { intervalDays, ease, reps } = prev

  if (grade < 3) {
    reps = 0
    intervalDays = 1
    ease = Math.max(1.3, ease)
  } else {
    reps += 1
    if (reps === 1) intervalDays = 1
    else if (reps === 2) intervalDays = 6
    else intervalDays = Math.round(intervalDays * ease)
    ease = Math.max(1.3, ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)))
  }

  // Clamp both growth factors: ease has a floor but no natural ceiling, and a
  // long grade-5 streak would otherwise grow intervalDays without bound until
  // dueDate overflows to an Invalid Date. 100 years is effectively "never due".
  ease = Math.min(3.0, ease)
  intervalDays = Math.min(36500, intervalDays)

  const dueDate = new Date(now)
  dueDate.setDate(dueDate.getDate() + intervalDays)

  return { intervalDays, ease, reps, dueDate }
}
