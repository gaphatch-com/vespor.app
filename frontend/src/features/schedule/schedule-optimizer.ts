// Pure heuristic scheduler for the smart schedule optimizer (FEAT-108). No
// Prisma, no I/O — takes plain data in, returns proposed blocks out, so the
// ranking logic can be reasoned about (and unit tested) independently of the
// API route that persists it.
//
// This is deliberately distinct from the existing Planner ("Today's plan"),
// which ranks *what's due*. This places *timed blocks* into the actual free
// gaps a day has, working around classes and anything already scheduled.

export type TimeInterval = { startTime: string; endTime: string }

export type SchedulableTask = {
  id: string
  title: string
  subjectId: string | null
  dueAt: string | null // ISO
  priority: "LOW" | "MEDIUM" | "HIGH"
}

export type ProposedBlock = {
  label: string
  startTime: string
  endTime: string
  subjectId: string | null
  taskId: string | null
}

export type OptimizerOptions = {
  /** Study window for the day. Defaults cover a typical waking day. */
  dayStart?: string
  dayEnd?: string
  /** Length of one focus block, in minutes. */
  blockMinutes?: number
  /** Break inserted after each block, in minutes. */
  breakMinutes?: number
  /** A leftover gap shorter than this is left empty rather than crammed. */
  minBlockMinutes?: number
  /** How many blocks of "deep work on the weakest subject" to generate once
   * the task queue runs out but free time remains. 0 disables the filler. */
  maxFillerBlocks?: number
}

const DEFAULTS: Required<OptimizerOptions> = {
  dayStart: "08:00",
  dayEnd: "22:00",
  blockMinutes: 50,
  breakMinutes: 10,
  minBlockMinutes: 20,
  maxFillerBlocks: 3,
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number)
  return h * 60 + m
}

function toHHMM(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, minutes))
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

/** Merges overlapping/adjacent intervals (in minutes) into a sorted, disjoint list. */
function mergeIntervals(
  intervals: { start: number; end: number }[]
): { start: number; end: number }[] {
  const sorted = [...intervals].sort((a, b) => a.start - b.start)
  const merged: { start: number; end: number }[] = []
  for (const iv of sorted) {
    const last = merged[merged.length - 1]
    if (last && iv.start <= last.end) {
      last.end = Math.max(last.end, iv.end)
    } else {
      merged.push({ ...iv })
    }
  }
  return merged
}

/** The gaps in [dayStart, dayEnd] not covered by `busy`. */
function freeWindows(
  dayStart: number,
  dayEnd: number,
  busy: { start: number; end: number }[]
): { start: number; end: number }[] {
  const merged = mergeIntervals(busy.filter((b) => b.end > dayStart && b.start < dayEnd))
  const windows: { start: number; end: number }[] = []
  let cursor = dayStart
  for (const b of merged) {
    const start = Math.max(b.start, dayStart)
    const end = Math.min(b.end, dayEnd)
    if (start > cursor) windows.push({ start: cursor, end: start })
    cursor = Math.max(cursor, end)
  }
  if (cursor < dayEnd) windows.push({ start: cursor, end: dayEnd })
  return windows
}

function daysUntil(iso: string, today: Date): number {
  const due = new Date(iso)
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate())
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((dueDay.getTime() - todayDay.getTime()) / 86_400_000)
}

const PRIORITY_WEIGHT: Record<SchedulableTask["priority"], number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
}

/** Higher = more urgent. Blends priority, due-date proximity, and — when a
 * subject is known — how weak the student's mastery of it is. */
export function urgencyScore(
  task: SchedulableTask,
  masteryBySubject: Map<string, number>,
  today: Date = new Date()
): number {
  let score = PRIORITY_WEIGHT[task.priority]

  if (task.dueAt) {
    const days = daysUntil(task.dueAt, today)
    if (days < 0) score += 5 // overdue outranks everything
    else if (days === 0) score += 4
    else if (days <= 2) score += 3
    else if (days <= 5) score += 1.5
  }

  if (task.subjectId && masteryBySubject.has(task.subjectId)) {
    const mastery = masteryBySubject.get(task.subjectId) as number
    score += ((100 - mastery) / 100) * 2 // 0–2, weaker subjects push harder
  }

  return score
}

/**
 * Builds a proposed set of study blocks for one day. Free time is computed as
 * [dayStart, dayEnd] minus classes and anything already on the schedule;
 * open tasks are ranked by urgencyScore and dropped into free windows in
 * order, one block each. If windows remain once tasks run out, filler blocks
 * target the single weakest subject (lowest masteryScore) — capped by
 * `maxFillerBlocks` so an empty task list doesn't fill an entire day.
 */
export function generateSchedule(
  classSlots: TimeInterval[],
  existingBlocks: TimeInterval[],
  tasks: SchedulableTask[],
  subjectMastery: Map<string, number>,
  subjectNames: Map<string, string>,
  options: OptimizerOptions = {},
  today: Date = new Date()
): ProposedBlock[] {
  const opts = { ...DEFAULTS, ...options }
  const dayStart = toMinutes(opts.dayStart)
  const dayEnd = toMinutes(opts.dayEnd)

  const busy = [...classSlots, ...existingBlocks].map((iv) => ({
    start: toMinutes(iv.startTime),
    end: toMinutes(iv.endTime),
  }))
  const windows = freeWindows(dayStart, dayEnd, busy)

  const ranked = [...tasks].sort((a, b) => {
    const diff = urgencyScore(b, subjectMastery, today) - urgencyScore(a, subjectMastery, today)
    if (diff !== 0) return diff
    if (a.dueAt && b.dueAt) return a.dueAt.localeCompare(b.dueAt)
    if (a.dueAt) return -1
    if (b.dueAt) return 1
    return 0
  })

  // Array.from rather than [...map.entries()] — this repo's tsconfig has no
  // explicit `target`/downlevelIteration, so spreading a Map iterator fails
  // to compile (TS2802); Array.from doesn't hit that check.
  const weakestSubjectId = Array.from(subjectMastery.entries()).sort(
    (a, b) => a[1] - b[1]
  )[0]?.[0]

  const blocks: ProposedBlock[] = []
  let taskIdx = 0
  let fillerCount = 0
  const step = opts.blockMinutes + opts.breakMinutes

  for (const window of windows) {
    let cursor = window.start
    while (window.end - cursor >= opts.minBlockMinutes) {
      const blockEnd = Math.min(cursor + opts.blockMinutes, window.end)

      if (taskIdx < ranked.length) {
        const task = ranked[taskIdx]
        taskIdx += 1
        blocks.push({
          label: task.title,
          startTime: toHHMM(cursor),
          endTime: toHHMM(blockEnd),
          subjectId: task.subjectId,
          taskId: task.id,
        })
      } else if (weakestSubjectId && fillerCount < opts.maxFillerBlocks) {
        fillerCount += 1
        blocks.push({
          label: `Deep work: ${subjectNames.get(weakestSubjectId) ?? "your weakest subject"}`,
          startTime: toHHMM(cursor),
          endTime: toHHMM(blockEnd),
          subjectId: weakestSubjectId,
          taskId: null,
        })
      } else {
        break // nothing left to schedule; leave the rest of the window free
      }

      cursor += step
    }
  }

  return blocks
}
