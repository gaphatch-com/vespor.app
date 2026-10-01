import { z } from "zod"
import { parseHm } from "@/lib/notifications/reminders"

// Pro-only AI study planner. The model proposes blocks; nothing it returns is
// trusted. sanitizePlan re-checks every block against hard limits (dates,
// hours, subject ids, overlaps, daily cap) so a hallucinated or careless plan
// can never double-book a class or exceed what the student asked for.

export const PLAN_HORIZON_DAYS = 28
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const HM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

const STUDY_START_MIN = 6 * 60 // 06:00
const STUDY_END_MIN = 23 * 60 + 30 // 23:30
const MIN_BLOCK_MIN = 15
const MAX_BLOCK_MIN = 180
const MAX_BLOCKS = 200

// .strict() rejects any field not listed here.
export const PlanBody = z
  .object({
    subjectIds: z.array(z.string().trim().min(1).max(100)).min(1).max(20),
    examDates: z
      .array(
        z
          .object({ subjectId: z.string().trim().min(1).max(100), date: DATE })
          .strict()
      )
      .min(1)
      .max(20),
    hoursPerDay: z.number().int().min(1).max(12),
    startDate: DATE.optional(),
  })
  .strict()

export function addDaysStr(dateStr: string, n: number): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function validatePlanRequest(
  body: z.infer<typeof PlanBody>,
  today: string
):
  | { ok: true; startDate: string; endDate: string }
  | { ok: false; error: string } {
  const startDate = body.startDate ?? today
  if (startDate < today) return { ok: false, error: "start_in_past" }

  const limit = addDaysStr(startDate, PLAN_HORIZON_DAYS)
  const selected = new Set(body.subjectIds)
  let endDate = startDate
  for (const e of body.examDates) {
    if (!selected.has(e.subjectId)) {
      return { ok: false, error: "exam_subject_not_selected" }
    }
    if (e.date < startDate || e.date > limit) {
      return { ok: false, error: "exam_out_of_range" }
    }
    if (e.date > endDate) endDate = e.date
  }
  return { ok: true, startDate, endDate }
}

export type Interval = { start: number; end: number }
export type CleanBlock = {
  date: string
  startTime: string
  endTime: string
  label: string
  subjectId: string | null
}

const AiBlock = z.object({
  date: DATE,
  startTime: HM,
  endTime: HM,
  label: z.string().trim().min(1).max(120),
  subjectId: z.string().nullable().optional(),
})

const overlaps = (a: Interval, b: Interval) =>
  a.start < b.end && b.start < a.end

export function sanitizePlan(
  raw: unknown,
  ctx: {
    startDate: string
    endDate: string
    subjectIds: Set<string>
    busyByDate: Map<string, Interval[]>
    maxMinutesPerDay: number
  }
): { blocks: CleanBlock[]; dropped: number } {
  const list =
    typeof raw === "object" &&
    raw !== null &&
    Array.isArray((raw as { blocks?: unknown }).blocks)
      ? (raw as { blocks: unknown[] }).blocks
      : []

  const capped = list.slice(0, MAX_BLOCKS)
  const candidates: CleanBlock[] = []
  for (const item of capped) {
    const parsed = AiBlock.safeParse(item)
    if (!parsed.success) continue
    candidates.push({
      date: parsed.data.date,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      label: parsed.data.label,
      subjectId: parsed.data.subjectId ?? null,
    })
  }
  candidates.sort(
    (a, b) =>
      a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
  )

  const accepted: CleanBlock[] = []
  const usedByDate = new Map<string, Interval[]>()
  const minutesByDate = new Map<string, number>()

  for (const c of candidates) {
    if (c.date < ctx.startDate || c.date > ctx.endDate) continue
    const start = parseHm(c.startTime)
    const end = parseHm(c.endTime)
    const length = end - start
    if (length < MIN_BLOCK_MIN || length > MAX_BLOCK_MIN) continue
    if (start < STUDY_START_MIN || end > STUDY_END_MIN) continue
    if (c.subjectId !== null && !ctx.subjectIds.has(c.subjectId)) continue

    const interval = { start, end }
    const busy = ctx.busyByDate.get(c.date) ?? []
    const used = usedByDate.get(c.date) ?? []
    if (busy.concat(used).some((i) => overlaps(interval, i))) continue

    const total = (minutesByDate.get(c.date) ?? 0) + length
    if (total > ctx.maxMinutesPerDay) continue

    accepted.push(c)
    usedByDate.set(c.date, used.concat(interval))
    minutesByDate.set(c.date, total)
  }

  return {
    blocks: accepted,
    dropped: list.length - accepted.length,
  }
}

export type PromptContext = {
  startDate: string
  endDate: string
  hoursPerDay: number
  subjects: {
    id: string
    name: string
    examDate: string
    mastery: number
    attendance: string
  }[]
  tasks: { title: string; subject: string | null; dueAt: string }[]
  /** One line per busy interval, e.g. "2026-10-01 10:00-11:00". */
  busy: string[]
}

export function buildPlanPrompt(ctx: PromptContext): {
  system: string
  user: string
} {
  const subjects = ctx.subjects
    .map(
      (s) =>
        `- id=${s.id} | ${s.name} | exam ${s.examDate} | mastery ${Math.round(s.mastery * 100)}% | attendance: ${s.attendance}`
    )
    .join("\n")
  const tasks =
    ctx.tasks.length > 0
      ? ctx.tasks
          .map(
            (t) =>
              `- ${t.title}${t.subject ? ` (${t.subject})` : ""}, due ${t.dueAt}`
          )
          .join("\n")
      : "- none"
  const busy = ctx.busy.length > 0 ? ctx.busy.join("\n") : "none"

  const system =
    "You are a study planner for Indian college students. Build a realistic revision schedule. Respond with ONLY valid JSON, no prose."

  const user = `Plan study blocks from ${ctx.startDate} to ${ctx.endDate}.

Subjects (use ONLY these ids):
${subjects}

Open tasks:
${tasks}

Already busy (classes and existing blocks; never overlap these):
${busy}

Rules:
- At most ${ctx.hoursPerDay} hours of study per day in total.
- Each block is 30 to 120 minutes, between 06:00 and 23:30.
- Give earlier exams and low-mastery subjects more time; taper revision toward each exam date; leave the day before an exam light.
- Leave short breaks between blocks; do not overlap busy times or other blocks.
- Label each block with what to do, for example "Revise trees and graphs".

Return JSON exactly:
{"blocks":[{"date":"YYYY-MM-DD","startTime":"HH:MM","endTime":"HH:MM","label":"...","subjectId":"<one of the ids above or null>"}]}`

  return { system, user }
}
