// The bunk calculator — the ⭐ hero feature.
//
// Two layers live here:
//   calculateBunk() — pure arithmetic on two numbers, used by the what-if
//                     slider where the caller already knows it has data.
//   summarize()     — the full picture from raw session rows: applies the
//                     counting rules, the requirement, and the status bands.
//
// THE COUNTING RULES, in one place. Everything that reports attendance must
// agree with this table or the app will contradict itself:
//
//   PRESENT / LATE / EXCUSED  → attended AND total
//   ABSENT                    → total only
//   sessionStatus CANCELLED   → neither (the class did not happen)
//   status null (unmarked)    → neither — unmarked is UNKNOWN, never an
//                               absence. Counting it against the student
//                               would punish them for the app's own gaps.

export type BunkResult = {
  attended: number
  total: number
  percentage: number
  threshold: number
  canBunk: number // how many MORE classes you can skip and stay >= threshold
  mustAttend: number // how many you must attend in a row to recover to threshold
  projectedPercentage: (futureBunks: number) => number
}

export function calculateBunk(
  attended: number,
  total: number,
  threshold = 75
): BunkResult {
  const percentage = total > 0 ? (attended / total) * 100 : 0

  // (attended) / (total + n) >= threshold/100  →  n <= attended/(threshold/100) - total
  const canBunk =
    threshold > 0
      ? Math.max(0, Math.floor(attended / (threshold / 100) - total))
      : 0

  // (attended + m) / (total + m) >= threshold/100
  const mustAttend =
    percentage < threshold && threshold < 100
      ? Math.ceil((threshold * total - 100 * attended) / (100 - threshold))
      : 0

  return {
    attended,
    total,
    percentage,
    threshold,
    canBunk,
    mustAttend,
    projectedPercentage: (futureBunks: number) =>
      total + futureBunks > 0 ? (attended / (total + futureBunks)) * 100 : 0,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Session-level summary
// ─────────────────────────────────────────────────────────────────────────────

export type AttendanceState = "safe" | "caution" | "critical" | "none"

export type AttendanceSummary = {
  attended: number
  total: number
  /** null when no class has been held yet — 0% would read as "you failed". */
  percentage: number | null
  /** null when the institution sets no requirement. */
  requiredPct: number | null
  /** Classes skippable while staying at or above the requirement. */
  canBunk: number | null
  /** Consecutive classes needed to climb back to the requirement. */
  mustAttend: number | null
  state: AttendanceState
}

/** Structural shape — satisfied by a Prisma row and by the JSON the API returns. */
export type CountableSession = {
  status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED" | null
  sessionStatus?: "SCHEDULED" | "HELD" | "CANCELLED" | null
}

const ATTENDED = ["PRESENT", "LATE", "EXCUSED"]

/** Applies the counting rules above. Manual adjustments are added on top, which
 *  is how a subject carries attendance from before the student found Vespor.
 *
 *  Defense in depth (BUG-032): clamp attended ≤ total and both ≥ 0. The write
 *  path already rejects impossible manual adjusts; this keeps a corrupt row
 *  from rendering as >100% if a second writer ever lands. */
export function countSessions(
  sessions: CountableSession[],
  adjust: { attended?: number; total?: number } = {}
): { attended: number; total: number } {
  const counted = sessions.filter(
    (s) => s.sessionStatus !== "CANCELLED" && s.status !== null
  )
  const total = Math.max(0, counted.length + (adjust.total ?? 0))
  const attended = Math.min(
    total,
    Math.max(
      0,
      counted.filter((s) => ATTENDED.includes(s.status as string)).length +
        (adjust.attended ?? 0)
    )
  )
  return { attended, total }
}

// The caution band. Sitting exactly on the requirement is not safe — one more
// absence drops you below it — so the five points above it read as a warning.
const CAUTION_BAND = 5

export function summarize(
  attended: number,
  total: number,
  requiredPct: number | null
): AttendanceSummary {
  const percentage =
    total === 0 ? null : Math.round((attended / total) * 10000) / 100

  if (requiredPct === null) {
    return {
      attended,
      total,
      percentage,
      requiredPct: null,
      canBunk: null,
      mustAttend: null,
      state: "none",
    }
  }

  const p = requiredPct / 100

  // attended / (total + x) >= p  →  x <= attended/p - total
  const canBunk = p > 0 ? Math.max(0, Math.floor(attended / p - total)) : 0

  // (attended + y) / (total + y) >= p  →  y >= (p·total - attended) / (1 - p)
  let mustAttend: number | null
  if (p >= 1) {
    mustAttend = null // a 100% requirement can never be recovered by attending
  } else if ((percentage ?? 0) >= requiredPct) {
    mustAttend = 0
  } else {
    mustAttend = Math.ceil((p * total - attended) / (1 - p))
  }

  let state: AttendanceState
  if (percentage === null) state = "none"
  else if (percentage < requiredPct) state = "critical"
  else if (percentage < requiredPct + CAUTION_BAND) state = "caution"
  else state = "safe"

  return {
    attended,
    total,
    percentage,
    requiredPct,
    canBunk,
    mustAttend,
    state,
  }
}

/** The status in words. Colour alone never carries the message — it is invisible
 *  to a screen reader and ambiguous to a colour-blind reader. */
export function marginSentence(s: AttendanceSummary): string {
  // "none" covers two different facts: no requirement exists, or a
  // requirement exists but nothing has been counted yet. Only the first is
  // "no requirement set" — telling a student with a 75% rule and no marked
  // classes that they have no requirement is simply wrong, and it is exactly
  // what every subject says the day they finish onboarding.
  if (s.requiredPct === null) return "No attendance requirement set"
  // The tick strip already says nothing has been counted; this line carries
  // the fact that strip cannot — what the student is actually being held to.
  if (s.total === 0)
    return `Requirement ${s.requiredPct}% — nothing counted yet`
  if (s.state === "critical") {
    return s.mustAttend === null
      ? "Below requirement"
      : `Below requirement — attend ${s.mustAttend} in a row to recover`
  }
  if (s.canBunk === 0)
    return "0 classes to spare — next absence drops you below"
  return `${s.canBunk} ${s.canBunk === 1 ? "class" : "classes"} to spare`
}
