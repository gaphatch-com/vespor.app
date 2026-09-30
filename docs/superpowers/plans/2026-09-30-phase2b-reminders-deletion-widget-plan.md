# Phase 2B — Reminders, Deletion, Idempotency, Widget, Study Plan, Contract Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish Phase 2: scheduled push reminders, account deletion, idempotent writes, the widget endpoint, the Pro study-plan endpoint, the `sync` rate tier, GitHub Actions scheduling, and a checked API contract.

**Architecture:** Pure, unit-tested modules under `frontend/src/lib/` (planners, sanitizers, builders, idempotency core) with thin Next.js route handlers that load data, call the pure code, and respond. Follows the existing route recipe. Production is never touched by any command in this plan.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Clerk v6, Prisma 6, Zod 4, Vitest 3, Supabase Storage, DeepSeek via `lib/ai/client.ts`, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-09-30-api-foundation-design.md` §3.3 to §3.10. Depends on Plan 2A (`docs/superpowers/plans/2026-09-30-phase2a-launch-gate-push-foundation.md`), already implemented: `claimDelivery`, `sendPush`, `PushDelivery` and `IdempotencyKey` tables, `AI_PLAN` enum value, Vitest.

## Global Constraints

- Commands run from the worktree root `/Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde` (`$WT`). Use absolute paths; shell cwd can drift.
- Prettier style: no semicolons, double quotes, 2-space indent, `trailingComma: es5`.
- Every API route: `serviceConfigured()` guard, `getCurrentUserId()`/`getOrCreateCurrentUser()`, `checkRateLimit()` with a `RATE_LIMITS` tier, `.strict()` Zod body, Prisma queries scoped to `userId`.
- Optional services are guarded (`xConfigured()`); nothing throws at import time.
- **`frontend/.env.local` and `database/.env.local` point at production.** Never run `npm run db:*`, `danger:*`, or start `next dev` without first exporting local `DATABASE_URL`/`DIRECT_URL` (shell variables override `.env.local`). Local Postgres 17 is at `postgresql://$(whoami)@localhost:5433/<db>` (no password); create a throwaway DB, drop it when done.
- Never `git add -A` or `git add .`. Add explicit paths. Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Test-first (RED then GREEN) for every new pure module; run `npm run test -w frontend`.
- Reminders default lead time comes from `NotificationPref.reminderLeadMinutes` (default 60), floored at 10 minutes (the cron interval) so a lead of 0 still fires.
- Push deep links: `vespor://today`, `vespor://task/{id}`, `vespor://subject/{id}`.
- Idempotency keys: 8 to 128 chars of `[A-Za-z0-9_-]`; replay header `Idempotent-Replay: true`; keys expire after 24 h; push deliveries purged after 14 days.
- `sync` rate tier: 120 requests per 60 s.
- Study plan: Pro only; horizon 28 days; study hours 06:00 to 23:30; blocks 15 to 180 minutes; at most 200 blocks parsed.
- Account deletion confirmation string is exactly `DELETE`.
- Time zones: user tz from `StudentProfile.timezone` (default `Asia/Kolkata`); "today" is the user's local date; `@db.Date` columns use UTC midnight of that date.

---

### Task 1: Shared cron authorization

**Files:**
- Create: `frontend/src/lib/auth/cron-auth.ts`
- Test: `frontend/src/lib/auth/cron-auth.test.ts`
- Modify: `frontend/src/app/api/cron/digest/route.ts` (the local `authorized` function)

**Interfaces:**
- Produces: `isCronAuthorized(authHeader: string | null, env: { CRON_SECRET?: string; NODE_ENV?: string }): boolean`. With no secret it allows only outside production. Comparison is constant-time.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/lib/auth/cron-auth.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import { isCronAuthorized } from "@/lib/auth/cron-auth"

describe("isCronAuthorized", () => {
  it("accepts the exact bearer secret", () => {
    expect(isCronAuthorized("Bearer s3cret", { CRON_SECRET: "s3cret" })).toBe(
      true
    )
  })
  it("rejects a wrong secret, a missing header, and a different length", () => {
    expect(isCronAuthorized("Bearer nope", { CRON_SECRET: "s3cret" })).toBe(
      false
    )
    expect(isCronAuthorized(null, { CRON_SECRET: "s3cret" })).toBe(false)
    expect(isCronAuthorized("Bearer s3cret-extra", { CRON_SECRET: "s3cret" })).toBe(
      false
    )
  })
  it("requires the Bearer prefix", () => {
    expect(isCronAuthorized("s3cret", { CRON_SECRET: "s3cret" })).toBe(false)
  })
  it("with no secret: open in development, closed in production", () => {
    expect(isCronAuthorized(null, { NODE_ENV: "development" })).toBe(true)
    expect(isCronAuthorized(null, { NODE_ENV: "production" })).toBe(false)
    expect(isCronAuthorized("Bearer x", { NODE_ENV: "production" })).toBe(false)
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "FAIL|Cannot find|passed|failed"`
Expected: FAIL, cannot find `@/lib/auth/cron-auth`.

- [ ] **Step 3: Implement**

Create `frontend/src/lib/auth/cron-auth.ts`:
```ts
import { timingSafeEqual } from "node:crypto"

// Shared gate for every /api/cron/* route. The bearer secret (CRON_SECRET) is
// the real authentication; callers are GitHub Actions and, in dev, curl.
export function isCronAuthorized(
  authHeader: string | null,
  env: { CRON_SECRET?: string; NODE_ENV?: string }
): boolean {
  const secret = env.CRON_SECRET
  // With no secret set, allow it in dev only. Production without a secret must
  // stay closed rather than fall open.
  if (!secret) return env.NODE_ENV !== "production"

  const expected = Buffer.from(`Bearer ${secret}`)
  const given = Buffer.from(authHeader ?? "")
  return given.length === expected.length && timingSafeEqual(given, expected)
}
```

- [ ] **Step 4: Run to verify pass**

Run the same command. Expected: `cron-auth` tests pass, all others still pass.

- [ ] **Step 5: Use it in the digest route**

In `frontend/src/app/api/cron/digest/route.ts` replace the whole `authorized` function:
```ts
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  // With no secret set, allow it in dev only. Production without a secret must
  // stay closed rather than fall open.
  if (!secret) return process.env.NODE_ENV !== "production"
  return req.headers.get("authorization") === `Bearer ${secret}`
}
```
with:
```ts
function authorized(req: Request): boolean {
  return isCronAuthorized(req.headers.get("authorization"), process.env)
}
```
and add to the imports at the top: `import { isCronAuthorized } from "@/lib/auth/cron-auth"`.

- [ ] **Step 6: Verify and commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2 && npm run test -w frontend 2>&1 | grep -E "passed|failed"
git add frontend/src/lib/auth/cron-auth.ts frontend/src/lib/auth/cron-auth.test.ts frontend/src/app/api/cron/digest/route.ts
git commit -m "refactor(cron): shared constant-time cron authorization

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Expected: tsc silent, lint clean, tests pass.

---

### Task 2: Day-of-week and today's class slots

**Files:**
- Create: `frontend/src/lib/time/day-of-week.ts`
- Test: `frontend/src/lib/time/day-of-week.test.ts`
- Create: `frontend/src/lib/schedule/today-slots.ts`
- Test: `frontend/src/lib/schedule/today-slots.test.ts`

**Interfaces:**
- Produces (`day-of-week.ts`): `DAY_BY_INDEX: DayOfWeek[]` (index 0 = SUN); `dayOfWeekFor(dateStr: string): DayOfWeek` for a `YYYY-MM-DD` calendar date.
- Produces (`today-slots.ts`): `type TodaySlot = { id: string; startTime: string; endTime: string; room: string | null; subjectId: string; subjectName: string; cancelled: boolean }`; `slotAppliesOn(slot: { effectiveFrom: Date | null; effectiveTo: Date | null }, dateStr: string): boolean` (inclusive bounds); `loadTodaySlots(userId: string, now: Date, timezone: string): Promise<{ date: string; slots: TodaySlot[] }>` where `date` is the user's local `YYYY-MM-DD` and slots are ordered by start time, already filtered to those whose effective window contains `date`, with `cancelled` true when today's session row is CANCELLED.
- Consumes: `localDate(now, timezone)` from `@/lib/notifications/digest`.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/time/day-of-week.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import { DAY_BY_INDEX, dayOfWeekFor } from "@/lib/time/day-of-week"

describe("dayOfWeekFor", () => {
  it("maps calendar dates to weekdays", () => {
    expect(dayOfWeekFor("2026-09-30")).toBe("WED")
    expect(dayOfWeekFor("2026-10-04")).toBe("SUN")
    expect(dayOfWeekFor("2026-10-05")).toBe("MON")
  })
  it("indexes Sunday first", () => {
    expect(DAY_BY_INDEX[0]).toBe("SUN")
    expect(DAY_BY_INDEX[6]).toBe("SAT")
  })
})
```
Create `frontend/src/lib/schedule/today-slots.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import { slotAppliesOn } from "@/lib/schedule/today-slots"

const d = (s: string) => new Date(`${s}T00:00:00.000Z`)

describe("slotAppliesOn", () => {
  it("applies when there is no window", () => {
    expect(
      slotAppliesOn({ effectiveFrom: null, effectiveTo: null }, "2026-09-30")
    ).toBe(true)
  })
  it("is inclusive at both ends", () => {
    const slot = { effectiveFrom: d("2026-09-01"), effectiveTo: d("2026-09-30") }
    expect(slotAppliesOn(slot, "2026-09-01")).toBe(true)
    expect(slotAppliesOn(slot, "2026-09-30")).toBe(true)
  })
  it("does not apply before the start or after the end", () => {
    const slot = { effectiveFrom: d("2026-09-10"), effectiveTo: d("2026-09-20") }
    expect(slotAppliesOn(slot, "2026-09-09")).toBe(false)
    expect(slotAppliesOn(slot, "2026-09-21")).toBe(false)
  })
  it("handles an open-ended window", () => {
    expect(
      slotAppliesOn({ effectiveFrom: d("2026-09-10"), effectiveTo: null }, "2027-01-01")
    ).toBe(true)
    expect(
      slotAppliesOn({ effectiveFrom: null, effectiveTo: d("2026-09-10") }, "2026-09-11")
    ).toBe(false)
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "FAIL|Cannot find|passed|failed"`
Expected: FAIL, cannot find the two modules.

- [ ] **Step 3: Implement**

Create `frontend/src/lib/time/day-of-week.ts`:
```ts
import type { DayOfWeek } from "@prisma/client"

// JS getUTCDay() is 0 = Sunday; the Prisma enum lists Monday first, so index by
// position in this array rather than by enum order.
export const DAY_BY_INDEX: DayOfWeek[] = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
]

/** Weekday of a YYYY-MM-DD calendar date, independent of the server timezone.
 *  Noon UTC keeps the date stable whichever way an offset would push it. */
export function dayOfWeekFor(dateStr: string): DayOfWeek {
  return DAY_BY_INDEX[new Date(`${dateStr}T12:00:00.000Z`).getUTCDay()]
}
```
Create `frontend/src/lib/schedule/today-slots.ts`:
```ts
import { prisma } from "@/lib/prisma"
import { localDate } from "@/lib/notifications/digest"
import { dayOfWeekFor } from "@/lib/time/day-of-week"

export type TodaySlot = {
  id: string
  startTime: string
  endTime: string
  room: string | null
  subjectId: string
  subjectName: string
  cancelled: boolean
}

function utcMidnight(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

/** A slot only produces classes inside its own window (inclusive), so dropping
 *  a subject mid-term stops future classes without erasing past ones. */
export function slotAppliesOn(
  slot: { effectiveFrom: Date | null; effectiveTo: Date | null },
  dateStr: string
): boolean {
  const day = new Date(`${dateStr}T00:00:00.000Z`).getTime()
  if (slot.effectiveFrom && day < utcMidnight(slot.effectiveFrom)) return false
  if (slot.effectiveTo && day > utcMidnight(slot.effectiveTo)) return false
  return true
}

/** The user's timetable for their local "today", with cancelled sessions
 *  flagged. Shared by the reminders cron and the widget endpoint. */
export async function loadTodaySlots(
  userId: string,
  now: Date,
  timezone: string
): Promise<{ date: string; slots: TodaySlot[] }> {
  const date = localDate(now, timezone)
  const rows = await prisma.classSlot.findMany({
    where: { userId, day: dayOfWeekFor(date) },
    orderBy: { startTime: "asc" },
    select: {
      id: true,
      startTime: true,
      endTime: true,
      room: true,
      subjectId: true,
      effectiveFrom: true,
      effectiveTo: true,
      subject: { select: { name: true } },
    },
  })
  const applicable = rows.filter((r) => slotAppliesOn(r, date))
  if (applicable.length === 0) return { date, slots: [] }

  const cancelledRows = await prisma.attendanceRecord.findMany({
    where: {
      userId,
      date: new Date(`${date}T00:00:00.000Z`),
      sessionStatus: "CANCELLED",
      slotId: { in: applicable.map((r) => r.id) },
    },
    select: { slotId: true },
  })
  const cancelled = new Set(cancelledRows.map((c) => c.slotId))

  return {
    date,
    slots: applicable.map((r) => ({
      id: r.id,
      startTime: r.startTime,
      endTime: r.endTime,
      room: r.room,
      subjectId: r.subjectId,
      subjectName: r.subject.name,
      cancelled: cancelled.has(r.id),
    })),
  }
}
```

- [ ] **Step 4: Verify GREEN, types, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
npm run test -w frontend 2>&1 | grep -E "passed|failed" && (cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2
git add frontend/src/lib/time frontend/src/lib/schedule
git commit -m "feat(schedule): day-of-week helper and today's class slots loader

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Expected: all tests pass, tsc silent, lint clean.

---

### Task 3: Per-subject attendance summaries

**Files:**
- Create: `frontend/src/lib/attendance/subject-summaries.ts`
- Test: `frontend/src/lib/attendance/subject-summaries.test.ts`

**Interfaces:**
- Produces: `type SubjectAttendanceInput = { id: string; name: string; minAttendancePct: number | null; manualAttendedAdjust: number; manualTotalAdjust: number; attendanceSetting: { minThreshold: number } | null }`; `type SubjectSummary = { subjectId: string; name: string; summary: AttendanceSummary; sentence: string }`; `requiredPctFor(s: Pick<SubjectAttendanceInput, "minAttendancePct" | "attendanceSetting">, profileMin: number | null): number | null` (precedence: per-subject setting, subject override, profile, none); `summarizeSubject(s: SubjectAttendanceInput, records: CountableSession[], profileMin: number | null): SubjectSummary`; `loadSubjectSummaries(userId: string, subjectIds?: string[]): Promise<SubjectSummary[]>`.
- Consumes: `countSessions`, `summarize`, `marginSentence`, `AttendanceSummary`, `CountableSession` from `@/lib/attendance/bunk-calculator` (the single source of attendance counting rules; do not reimplement them).

- [ ] **Step 1: Write the failing test**

Create `frontend/src/lib/attendance/subject-summaries.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import {
  requiredPctFor,
  summarizeSubject,
  type SubjectAttendanceInput,
} from "@/lib/attendance/subject-summaries"

const base: SubjectAttendanceInput = {
  id: "s1",
  name: "Data Structures",
  minAttendancePct: null,
  manualAttendedAdjust: 0,
  manualTotalAdjust: 0,
  attendanceSetting: null,
}
const P = { status: "PRESENT" as const, sessionStatus: "HELD" as const }
const A = { status: "ABSENT" as const, sessionStatus: "HELD" as const }

describe("requiredPctFor", () => {
  it("prefers the per-subject setting, then the override, then the profile", () => {
    expect(
      requiredPctFor(
        { minAttendancePct: 70, attendanceSetting: { minThreshold: 80 } },
        75
      )
    ).toBe(80)
    expect(
      requiredPctFor({ minAttendancePct: 70, attendanceSetting: null }, 75)
    ).toBe(70)
    expect(
      requiredPctFor({ minAttendancePct: null, attendanceSetting: null }, 75)
    ).toBe(75)
  })
  it("is null when nothing sets a requirement", () => {
    expect(
      requiredPctFor({ minAttendancePct: null, attendanceSetting: null }, null)
    ).toBeNull()
  })
})

describe("summarizeSubject", () => {
  it("reports a safe subject with classes to spare", () => {
    const records = [...Array(9).fill(P), A]
    const r = summarizeSubject(base, records, 75)
    expect(r.summary.state).toBe("safe")
    expect(r.summary.canBunk).toBe(2)
    expect(r.sentence).toBe("2 classes to spare")
    expect(r.subjectId).toBe("s1")
    expect(r.name).toBe("Data Structures")
  })
  it("reports a critical subject with the recovery count", () => {
    const records = [...Array(6).fill(P), ...Array(4).fill(A)]
    const r = summarizeSubject(base, records, 75)
    expect(r.summary.state).toBe("critical")
    expect(r.sentence).toBe("Below requirement — attend 6 in a row to recover")
  })
  it("ignores unmarked and cancelled sessions", () => {
    const records = [
      P,
      { status: null, sessionStatus: "HELD" as const },
      { status: "ABSENT" as const, sessionStatus: "CANCELLED" as const },
    ]
    const r = summarizeSubject(base, records, 75)
    expect(r.summary.attended).toBe(1)
    expect(r.summary.total).toBe(1)
  })
  it("adds manual carry-over adjustments", () => {
    const r = summarizeSubject(
      { ...base, manualAttendedAdjust: 8, manualTotalAdjust: 10 },
      [P],
      75
    )
    expect(r.summary.attended).toBe(9)
    expect(r.summary.total).toBe(11)
  })
  it("has no state when there is no requirement", () => {
    const r = summarizeSubject(base, [P], null)
    expect(r.summary.state).toBe("none")
    expect(r.sentence).toBe("No attendance requirement set")
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "FAIL|Cannot find|passed|failed"`
Expected: FAIL, cannot find `@/lib/attendance/subject-summaries`.

- [ ] **Step 3: Implement**

Create `frontend/src/lib/attendance/subject-summaries.ts`:
```ts
import { prisma } from "@/lib/prisma"
import {
  countSessions,
  marginSentence,
  summarize,
  type AttendanceSummary,
  type CountableSession,
} from "@/lib/attendance/bunk-calculator"

// Per-subject attendance for anything that reports it outside the attendance
// screens (push reminders, the widget). All counting goes through
// lib/attendance/bunk-calculator.ts; this file only assembles the inputs.

export type SubjectAttendanceInput = {
  id: string
  name: string
  minAttendancePct: number | null
  manualAttendedAdjust: number
  manualTotalAdjust: number
  attendanceSetting: { minThreshold: number } | null
}

export type SubjectSummary = {
  subjectId: string
  name: string
  summary: AttendanceSummary
  sentence: string
}

/** Same precedence the digest uses: the per-subject setting, then the
 *  subject's override, then the profile-wide rule, else no requirement. */
export function requiredPctFor(
  s: Pick<SubjectAttendanceInput, "minAttendancePct" | "attendanceSetting">,
  profileMin: number | null
): number | null {
  return s.attendanceSetting?.minThreshold ?? s.minAttendancePct ?? profileMin ?? null
}

export function summarizeSubject(
  s: SubjectAttendanceInput,
  records: CountableSession[],
  profileMin: number | null
): SubjectSummary {
  const { attended, total } = countSessions(records, {
    attended: s.manualAttendedAdjust,
    total: s.manualTotalAdjust,
  })
  const summary = summarize(attended, total, requiredPctFor(s, profileMin))
  return {
    subjectId: s.id,
    name: s.name,
    summary,
    sentence: marginSentence(summary),
  }
}

export async function loadSubjectSummaries(
  userId: string,
  subjectIds?: string[]
): Promise<SubjectSummary[]> {
  const [subjects, profile] = await Promise.all([
    prisma.subject.findMany({
      where: { userId, ...(subjectIds ? { id: { in: subjectIds } } : {}) },
      select: {
        id: true,
        name: true,
        minAttendancePct: true,
        manualAttendedAdjust: true,
        manualTotalAdjust: true,
        attendanceSetting: { select: { minThreshold: true } },
      },
    }),
    prisma.studentProfile.findUnique({
      where: { userId },
      select: { minAttendancePct: true },
    }),
  ])
  if (subjects.length === 0) return []

  const records = await prisma.attendanceRecord.findMany({
    where: { userId, subjectId: { in: subjects.map((s) => s.id) } },
    select: { subjectId: true, status: true, sessionStatus: true },
  })
  const bySubject = new Map<string, CountableSession[]>()
  for (const r of records) {
    const list = bySubject.get(r.subjectId) ?? []
    list.push(r)
    bySubject.set(r.subjectId, list)
  }

  const profileMin = profile?.minAttendancePct ?? null
  return subjects.map((s) =>
    summarizeSubject(s, bySubject.get(s.id) ?? [], profileMin)
  )
}
```

- [ ] **Step 4: Verify GREEN, types, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
npm run test -w frontend 2>&1 | grep -E "passed|failed" && (cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2
git add frontend/src/lib/attendance/subject-summaries.ts frontend/src/lib/attendance/subject-summaries.test.ts
git commit -m "feat(attendance): per-subject summaries for reminders and widget

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Expected: tests pass (5 new), tsc silent, lint clean. If the test expecting `"2 classes to spare"` fails, re-check `marginSentence` in `bunk-calculator.ts` (9 attended of 10 at 75%: `canBunk` = floor(9/0.75 - 10) = 2).

---

### Task 4: Reminder planner and delivery release

**Files:**
- Create: `frontend/src/lib/notifications/reminders.ts`
- Test: `frontend/src/lib/notifications/reminders.test.ts`
- Modify: `frontend/src/lib/notifications/delivery.ts` (add `releaseDelivery`)
- Modify: `frontend/src/lib/notifications/delivery.test.ts` (add release tests)

**Interfaces:**
- Produces (`reminders.ts`): `MIN_LEAD_MINUTES = 10`; `parseHm(hm: string): number` (minutes since midnight); `localMinutes(now: Date, timezone: string): number`; `effectiveLead(leadMinutes: number): number`; `classIsDue(startMin: number, nowMin: number, leadMinutes: number): boolean`; `taskIsDue(dueAt: Date, now: Date, leadMinutes: number): boolean`; `type PlannedPush = { kind: DeliveryKind; refKey: string; title: string; body: string; url: string }`; `type PlanInput` (below); `planReminders(input: PlanInput): PlannedPush[]`.
- Produces (`delivery.ts`): `releaseDelivery(userId: string, kind: DeliveryKind, refKey: string, db?: ReleaseDb): Promise<void>`, used when a send fails so the next cron run retries.
- `PlanInput = { now: Date; timezone: string; prefs: { pushEnabled: boolean; taskReminders: boolean; attendanceAlerts: boolean; reminderLeadMinutes: number }; slots: TodaySlot[]; tasks: { id: string; title: string; dueAt: Date; subjectName: string | null }[]; criticalSubjects: Map<string, { name: string; percentage: number | null; required: number | null }> }`.
- Consumes: `TodaySlot` from `@/lib/schedule/today-slots`; `localDate` from `@/lib/notifications/digest`; `DeliveryKind` from `@/lib/notifications/delivery`.
- Semantics: a class reminder is planned when `0 <= start - now <= effectiveLead` minutes and the slot is not cancelled; refKey `${slotId}:${localDate}`. An attendance alert is planned once per subject per day alongside that subject's class reminder when the subject is critical and `attendanceAlerts` is on; refKey `${subjectId}:${localDate}`. A task reminder is planned when `0 < due - now <= effectiveLead`; refKey `${taskId}:${dueAt ISO}`.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/notifications/reminders.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import {
  classIsDue,
  effectiveLead,
  localMinutes,
  parseHm,
  planReminders,
  taskIsDue,
  type PlanInput,
} from "@/lib/notifications/reminders"

// 2026-09-30 10:00 in Asia/Kolkata (UTC+5:30)
const NOW = new Date("2026-09-30T04:30:00Z")

const slot = (over: Partial<PlanInput["slots"][number]> = {}) => ({
  id: "slot1",
  startTime: "10:30",
  endTime: "11:30",
  room: null,
  subjectId: "sub1",
  subjectName: "Data Structures",
  cancelled: false,
  ...over,
})

function input(over: Partial<PlanInput> = {}): PlanInput {
  return {
    now: NOW,
    timezone: "Asia/Kolkata",
    prefs: {
      pushEnabled: true,
      taskReminders: true,
      attendanceAlerts: true,
      reminderLeadMinutes: 60,
    },
    slots: [],
    tasks: [],
    criticalSubjects: new Map(),
    ...over,
  }
}

describe("time helpers", () => {
  it("parseHm returns minutes since midnight", () => {
    expect(parseHm("00:00")).toBe(0)
    expect(parseHm("10:30")).toBe(630)
    expect(parseHm("23:59")).toBe(1439)
  })
  it("localMinutes reads the user's clock", () => {
    expect(localMinutes(NOW, "Asia/Kolkata")).toBe(600)
    expect(localMinutes(new Date("2026-09-30T12:00:00Z"), "America/New_York")).toBe(480)
  })
  it("localMinutes handles local midnight without returning 24:xx", () => {
    expect(localMinutes(new Date("2026-09-29T18:35:00Z"), "Asia/Kolkata")).toBe(5)
  })
  it("localMinutes falls back to UTC for an unknown timezone", () => {
    expect(localMinutes(new Date("2026-09-30T01:15:00Z"), "Nope/Zone")).toBe(75)
  })
  it("effectiveLead floors at the cron interval", () => {
    expect(effectiveLead(0)).toBe(10)
    expect(effectiveLead(5)).toBe(10)
    expect(effectiveLead(60)).toBe(60)
  })
})

describe("classIsDue", () => {
  it("is due inside the lead window and at the start minute", () => {
    expect(classIsDue(630, 600, 60)).toBe(true)
    expect(classIsDue(600, 600, 60)).toBe(true)
  })
  it("is not due beyond the lead or after the start", () => {
    expect(classIsDue(720, 600, 60)).toBe(false)
    expect(classIsDue(540, 600, 60)).toBe(false)
  })
  it("a zero lead still fires within the cron interval", () => {
    expect(classIsDue(608, 600, 0)).toBe(true)
    expect(classIsDue(615, 600, 0)).toBe(false)
  })
})

describe("taskIsDue", () => {
  it("is due when the deadline is inside the window and in the future", () => {
    expect(taskIsDue(new Date(NOW.getTime() + 30 * 60_000), NOW, 60)).toBe(true)
  })
  it("is not due when already past or too far away", () => {
    expect(taskIsDue(new Date(NOW.getTime() - 60_000), NOW, 60)).toBe(false)
    expect(taskIsDue(new Date(NOW.getTime() + 120 * 60_000), NOW, 60)).toBe(false)
  })
})

describe("planReminders", () => {
  it("plans a class reminder with copy, key and deep link", () => {
    const plan = planReminders(input({ slots: [slot({ room: "B204" })] }))
    expect(plan).toEqual([
      {
        kind: "class",
        refKey: "slot1:2026-09-30",
        title: "Data Structures at 10:30",
        body: "Starts in 30 min · B204",
        url: "vespor://today",
      },
    ])
  })
  it("omits the room when there is none", () => {
    const plan = planReminders(input({ slots: [slot()] }))
    expect(plan[0].body).toBe("Starts in 30 min")
  })
  it("skips cancelled, distant and already started classes", () => {
    const plan = planReminders(
      input({
        slots: [
          slot({ id: "a", cancelled: true }),
          slot({ id: "b", startTime: "13:00" }),
          slot({ id: "c", startTime: "09:00" }),
        ],
      })
    )
    expect(plan).toEqual([])
  })
  it("plans nothing when push is off", () => {
    const plan = planReminders(
      input({
        prefs: {
          pushEnabled: false,
          taskReminders: true,
          attendanceAlerts: true,
          reminderLeadMinutes: 60,
        },
        slots: [slot()],
      })
    )
    expect(plan).toEqual([])
  })
  it("adds one attendance alert per critical subject, even with two classes", () => {
    const plan = planReminders(
      input({
        slots: [slot(), slot({ id: "slot2", startTime: "10:45" })],
        criticalSubjects: new Map([
          ["sub1", { name: "Data Structures", percentage: 66.67, required: 75 }],
        ]),
      })
    )
    expect(plan.filter((p) => p.kind === "attendance")).toEqual([
      {
        kind: "attendance",
        refKey: "sub1:2026-09-30",
        title: "Attendance alert: Data Structures",
        body: "You're at 67%, below your 75% requirement. Today's class counts.",
        url: "vespor://subject/sub1",
      },
    ])
    expect(plan.filter((p) => p.kind === "class")).toHaveLength(2)
  })
  it("respects the attendance alert preference", () => {
    const plan = planReminders(
      input({
        prefs: {
          pushEnabled: true,
          taskReminders: true,
          attendanceAlerts: false,
          reminderLeadMinutes: 60,
        },
        slots: [slot()],
        criticalSubjects: new Map([
          ["sub1", { name: "Data Structures", percentage: 60, required: 75 }],
        ]),
      })
    )
    expect(plan.map((p) => p.kind)).toEqual(["class"])
  })
  it("plans a task reminder keyed by the deadline", () => {
    const due = new Date(NOW.getTime() + 30 * 60_000)
    const plan = planReminders(
      input({
        tasks: [{ id: "t1", title: "Lab record", dueAt: due, subjectName: "DBMS" }],
      })
    )
    expect(plan).toEqual([
      {
        kind: "task",
        refKey: `t1:${due.toISOString()}`,
        title: "Lab record",
        body: "DBMS · due in 30 min",
        url: "vespor://task/t1",
      },
    ])
  })
  it("respects the task reminder preference and skips far deadlines", () => {
    const near = new Date(NOW.getTime() + 30 * 60_000)
    const far = new Date(NOW.getTime() + 6 * 3600_000)
    const off = planReminders(
      input({
        prefs: {
          pushEnabled: true,
          taskReminders: false,
          attendanceAlerts: true,
          reminderLeadMinutes: 60,
        },
        tasks: [{ id: "t1", title: "x", dueAt: near, subjectName: null }],
      })
    )
    expect(off).toEqual([])
    const farOnly = planReminders(
      input({ tasks: [{ id: "t2", title: "y", dueAt: far, subjectName: null }] })
    )
    expect(farOnly).toEqual([])
  })
  it("words a task without a subject plainly", () => {
    const plan = planReminders(
      input({
        tasks: [
          {
            id: "t3",
            title: "Read ch. 4",
            dueAt: new Date(NOW.getTime() + 20 * 60_000),
            subjectName: null,
          },
        ],
      })
    )
    expect(plan[0].body).toBe("Due in 20 min")
  })
})
```
Append to `frontend/src/lib/notifications/delivery.test.ts` (add `releaseDelivery` to the import line and this block at the end):
```ts
import { releaseDelivery } from "@/lib/notifications/delivery"

describe("releaseDelivery", () => {
  it("deletes exactly the claimed row", async () => {
    const calls: unknown[] = []
    const db = {
      pushDelivery: {
        deleteMany: async (args: unknown) => {
          calls.push(args)
          return { count: 1 }
        },
      },
    }
    await releaseDelivery("u1", "task", "t1:2026-09-30T05:00:00.000Z", db)
    expect(calls).toEqual([
      { where: { userId: "u1", kind: "task", refKey: "t1:2026-09-30T05:00:00.000Z" } },
    ])
  })
})
```
(Put the `releaseDelivery` import next to the existing `claimDelivery` import instead of a second import statement: `import { claimDelivery, releaseDelivery } from "@/lib/notifications/delivery"`.)

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "FAIL|Cannot find|not a function|passed|failed"`
Expected: FAIL: `reminders` module missing, and `releaseDelivery` is not exported.

- [ ] **Step 3: Implement `releaseDelivery`**

Append to `frontend/src/lib/notifications/delivery.ts`:
```ts
export type ReleaseDb = {
  pushDelivery: {
    deleteMany(args: {
      where: { userId: string; kind: string; refKey: string }
    }): Promise<unknown>
  }
}

/**
 * Give a claim back. Called when a send failed outright (every device errored),
 * so the next cron run can try again instead of the reminder being lost. A
 * reminder whose window has passed simply stops being planned.
 */
export async function releaseDelivery(
  userId: string,
  kind: DeliveryKind,
  refKey: string,
  db: ReleaseDb = prisma
): Promise<void> {
  await db.pushDelivery.deleteMany({ where: { userId, kind, refKey } })
}
```

- [ ] **Step 4: Implement the planner**

Create `frontend/src/lib/notifications/reminders.ts`:
```ts
import { localDate } from "@/lib/notifications/digest"
import type { DeliveryKind } from "@/lib/notifications/delivery"
import type { TodaySlot } from "@/lib/schedule/today-slots"

// Decides which push reminders a user should get right now. Pure: it takes the
// data already loaded and returns what to send, so the cron handler stays thin
// and this can be tested without a database.

/** The reminders cron runs every 10 minutes, so a shorter lead could never
 *  fire. Anything below this is raised to it. */
export const MIN_LEAD_MINUTES = 10

export type PlannedPush = {
  kind: DeliveryKind
  refKey: string
  title: string
  body: string
  url: string
}

export type PlanInput = {
  now: Date
  timezone: string
  prefs: {
    pushEnabled: boolean
    taskReminders: boolean
    attendanceAlerts: boolean
    reminderLeadMinutes: number
  }
  slots: TodaySlot[]
  tasks: { id: string; title: string; dueAt: Date; subjectName: string | null }[]
  criticalSubjects: Map<
    string,
    { name: string; percentage: number | null; required: number | null }
  >
}

export function parseHm(hm: string): number {
  const [h, m] = hm.split(":").map(Number)
  return h * 60 + m
}

/** Minutes since local midnight in the user's timezone. hourCycle h23 avoids
 *  the "24:05" some engines print at midnight with hour12:false. */
export function localMinutes(now: Date, timezone: string): number {
  try {
    const text = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(now)
    return parseHm(text)
  } catch {
    // An unknown timezone must not break the run.
    return now.getUTCHours() * 60 + now.getUTCMinutes()
  }
}

export function effectiveLead(leadMinutes: number): number {
  return Math.max(leadMinutes, MIN_LEAD_MINUTES)
}

export function classIsDue(
  startMin: number,
  nowMin: number,
  leadMinutes: number
): boolean {
  const d = startMin - nowMin
  return d >= 0 && d <= effectiveLead(leadMinutes)
}

export function taskIsDue(dueAt: Date, now: Date, leadMinutes: number): boolean {
  const ms = dueAt.getTime() - now.getTime()
  return ms > 0 && ms <= effectiveLead(leadMinutes) * 60_000
}

export function planReminders(input: PlanInput): PlannedPush[] {
  const { now, timezone, prefs } = input
  if (!prefs.pushEnabled) return []

  const today = localDate(now, timezone)
  const nowMin = localMinutes(now, timezone)
  const out: PlannedPush[] = []
  const alerted = new Set<string>()

  const slots = [...input.slots].sort((a, b) =>
    a.startTime.localeCompare(b.startTime)
  )
  for (const slot of slots) {
    if (slot.cancelled) continue
    const start = parseHm(slot.startTime)
    if (!classIsDue(start, nowMin, prefs.reminderLeadMinutes)) continue

    const away = start - nowMin
    const lead = away === 0 ? "Starting now" : `Starts in ${away} min`
    out.push({
      kind: "class",
      refKey: `${slot.id}:${today}`,
      title: `${slot.subjectName} at ${slot.startTime}`,
      body: slot.room ? `${lead} · ${slot.room}` : lead,
      url: "vespor://today",
    })

    if (prefs.attendanceAlerts && !alerted.has(slot.subjectId)) {
      const crit = input.criticalSubjects.get(slot.subjectId)
      if (crit) {
        alerted.add(slot.subjectId)
        const numbers =
          crit.percentage !== null && crit.required !== null
            ? `You're at ${Math.round(crit.percentage)}%, below your ${crit.required}% requirement.`
            : "You're below your attendance requirement."
        out.push({
          kind: "attendance",
          refKey: `${slot.subjectId}:${today}`,
          title: `Attendance alert: ${crit.name}`,
          body: `${numbers} Today's class counts.`,
          url: `vespor://subject/${slot.subjectId}`,
        })
      }
    }
  }

  if (prefs.taskReminders) {
    for (const task of input.tasks) {
      if (!taskIsDue(task.dueAt, now, prefs.reminderLeadMinutes)) continue
      const minutes = Math.ceil((task.dueAt.getTime() - now.getTime()) / 60_000)
      out.push({
        kind: "task",
        refKey: `${task.id}:${task.dueAt.toISOString()}`,
        title: task.title,
        body: task.subjectName
          ? `${task.subjectName} · due in ${minutes} min`
          : `Due in ${minutes} min`,
        url: `vespor://task/${task.id}`,
      })
    }
  }

  return out
}
```

- [ ] **Step 5: Verify GREEN, types, lint, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
npm run test -w frontend 2>&1 | grep -E "✓|FAIL|passed|failed" && (cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2
git add frontend/src/lib/notifications/reminders.ts frontend/src/lib/notifications/reminders.test.ts frontend/src/lib/notifications/delivery.ts frontend/src/lib/notifications/delivery.test.ts
git commit -m "feat(push): reminder planner and releasable delivery claims

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Expected: reminders (about 20 tests) and delivery tests pass; tsc silent; lint clean.

---

### Task 5: Reminders cron route

**Files:**
- Create: `frontend/src/app/api/cron/reminders/route.ts`

**Interfaces:**
- Consumes: `isCronAuthorized` (Task 1), `loadTodaySlots` (Task 2), `loadSubjectSummaries` (Task 3), `planReminders`, `classIsDue`, `effectiveLead`, `localMinutes`, `parseHm` (Task 4), `claimDelivery`, `releaseDelivery` (Task 4 and Plan 2A), `sendPush`, `pushConfigured` (Plan 2A), `localDate` from digest.
- Produces: `GET /api/cron/reminders[?dry=1]` returning `{ dry, considered, planned, sent, duplicates, failed, exhausted, purged }` or `{ skipped: "not configured" | "push not configured" }`. Bearer `CRON_SECRET` required in production. Only users with `pushEnabled` and at least one push token are scanned. Purges `IdempotencyKey` rows older than 24 h and `PushDelivery` rows older than 14 days (not in dry mode).

The route is data loading and side effects around already-tested pure code, so it is verified by the walkthrough in Task 13 rather than a unit test.

- [ ] **Step 1: Write the route**

Create `frontend/src/app/api/cron/reminders/route.ts`:
```ts
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isCronAuthorized } from "@/lib/auth/cron-auth"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { loadTodaySlots } from "@/lib/schedule/today-slots"
import { loadSubjectSummaries } from "@/lib/attendance/subject-summaries"
import { localDate } from "@/lib/notifications/digest"
import { pushConfigured, sendPush } from "@/lib/notifications/notify"
import { claimDelivery, releaseDelivery } from "@/lib/notifications/delivery"
import {
  classIsDue,
  effectiveLead,
  localMinutes,
  parseHm,
  planReminders,
} from "@/lib/notifications/reminders"

// Class, deadline and attendance push reminders.
//
// Driven every 10 minutes by .github/workflows/cron.yml (Vercel Hobby cannot
// run sub-daily crons). Idempotent: every reminder is claimed in push_deliveries
// before it is sent, so overlapping or retried runs never double-notify.
//
// Cost: only users with push enabled AND a registered device are scanned, and
// per-user work is a handful of small queries. If `exhausted` is true across
// runs, raise MAX_SENDS or split the scan.
//
// Protected by CRON_SECRET (Bearer token).

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const SCAN_PAGE = 200
const MAX_SENDS = 500
const DAY_MS = 86_400_000

export async function GET(req: Request) {
  // IP-based, ahead of the secret check: the bearer token is the real gate,
  // this just caps the compute spent on repeated unauthorized probing.
  const limit = checkRateLimit(
    `${getClientIp(req)}:cron-reminders`,
    RATE_LIMITS.cron.limit,
    RATE_LIMITS.cron.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  if (!isCronAuthorized(req.headers.get("authorization"), process.env)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ skipped: "not configured" })
  }

  // ?dry=1 runs selection and planning but sends, claims and deletes nothing.
  const dry = new URL(req.url).searchParams.get("dry") === "1"
  const now = new Date()

  let purged = 0
  if (!dry) {
    const keys = await prisma.idempotencyKey.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - DAY_MS) } },
    })
    const deliveries = await prisma.pushDelivery.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - 14 * DAY_MS) } },
    })
    purged = keys.count + deliveries.count
  }

  // Claiming a reminder without being able to send it would burn it. Skip the
  // whole run instead.
  if (!dry && !pushConfigured()) {
    return NextResponse.json({ skipped: "push not configured", purged })
  }

  let considered = 0
  let planned = 0
  let sent = 0
  let duplicates = 0
  let failed = 0
  let exhausted = false
  let cursor: string | undefined

  scan: for (;;) {
    const page = await prisma.notificationPref.findMany({
      where: { pushEnabled: true, user: { pushTokens: { some: {} } } },
      orderBy: { userId: "asc" },
      take: SCAN_PAGE,
      ...(cursor ? { skip: 1, cursor: { userId: cursor } } : {}),
      select: {
        userId: true,
        pushEnabled: true,
        taskReminders: true,
        attendanceAlerts: true,
        reminderLeadMinutes: true,
        user: { select: { studentProfile: { select: { timezone: true } } } },
      },
    })
    if (page.length === 0) break

    for (const p of page) {
      considered++
      const timezone = p.user.studentProfile?.timezone ?? "Asia/Kolkata"
      const nowMin = localMinutes(now, timezone)

      const { slots } = await loadTodaySlots(p.userId, now, timezone)
      const dueSlots = slots.filter((s) =>
        classIsDue(parseHm(s.startTime), nowMin, p.reminderLeadMinutes)
      )

      const tasks = p.taskReminders
        ? await prisma.task.findMany({
            where: {
              userId: p.userId,
              completed: false,
              dueAt: {
                gt: now,
                lte: new Date(
                  now.getTime() + effectiveLead(p.reminderLeadMinutes) * 60_000
                ),
              },
            },
            select: {
              id: true,
              title: true,
              dueAt: true,
              subject: { select: { name: true } },
            },
          })
        : []

      if (dueSlots.length === 0 && tasks.length === 0) continue

      // Attendance is only evaluated for subjects with a class about to start.
      const criticalSubjects = new Map<
        string,
        { name: string; percentage: number | null; required: number | null }
      >()
      if (p.attendanceAlerts && dueSlots.length > 0) {
        const summaries = await loadSubjectSummaries(p.userId, [
          ...new Set(dueSlots.map((s) => s.subjectId)),
        ])
        for (const s of summaries) {
          if (s.summary.state === "critical") {
            criticalSubjects.set(s.subjectId, {
              name: s.name,
              percentage: s.summary.percentage,
              required: s.summary.requiredPct,
            })
          }
        }
      }

      const plan = planReminders({
        now,
        timezone,
        prefs: {
          pushEnabled: p.pushEnabled,
          taskReminders: p.taskReminders,
          attendanceAlerts: p.attendanceAlerts,
          reminderLeadMinutes: p.reminderLeadMinutes,
        },
        slots: dueSlots,
        tasks: tasks.map((t) => ({
          id: t.id,
          title: t.title,
          dueAt: t.dueAt as Date,
          subjectName: t.subject?.name ?? null,
        })),
        criticalSubjects,
      })

      for (const item of plan) {
        planned++
        if (dry) continue

        if (!(await claimDelivery(p.userId, item.kind, item.refKey))) {
          duplicates++
          continue
        }
        const result = await sendPush(p.userId, {
          title: item.title,
          body: item.body,
          url: item.url,
        })
        if (result.sent && result.sent > 0) {
          sent++
        } else {
          // Nothing reached a device: give the claim back so the next run
          // retries while the reminder is still relevant.
          failed++
          await releaseDelivery(p.userId, item.kind, item.refKey)
        }
        if (sent + failed >= MAX_SENDS) {
          exhausted = true
          break scan
        }
      }
    }

    cursor = page[page.length - 1].userId
    if (page.length < SCAN_PAGE) break
  }

  return NextResponse.json({
    dry,
    considered,
    planned,
    sent,
    duplicates,
    failed,
    exhausted,
    purged,
    // Local date of the server's own clock, for correlating runs in logs.
    runDate: localDate(now, "UTC"),
  })
}
```

- [ ] **Step 2: Verify types, lint, build the route**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2
```
Expected: tsc silent, lint clean. If `tsc` reports `p.user.studentProfile` or `dueAt` typing errors, the Prisma client is stale: run `npx prisma generate --schema database/prisma/schema.prisma` with dummy env (see Plan 2A Task 6 Step 1) and retry.

- [ ] **Step 3: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
git add frontend/src/app/api/cron/reminders/route.ts
git commit -m "feat(push): reminders cron for classes, deadlines, attendance alerts

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Idempotent writes

**Files:**
- Create: `frontend/src/lib/idempotency/core.ts`
- Test: `frontend/src/lib/idempotency/core.test.ts`
- Create: `frontend/src/lib/idempotency/index.ts`
- Modify: `frontend/src/app/api/tasks/route.ts` (POST), `frontend/src/app/api/notes/route.ts` (POST), `frontend/src/app/api/attendance/route.ts` (POST)

**Interfaces:**
- Produces (`core.ts`): `KEY_PATTERN`, `IN_FLIGHT_STALE_MS = 60_000`, `isValidKey(key: string): boolean`; `type StoredKey = { route: string; responseStatus: number; responseBody: unknown; createdAt: Date }`; `interface IdempotencyStore { insert(userId, key, route, now): Promise<boolean>; find(userId, key): Promise<StoredKey | null>; complete(userId, key, status, body): Promise<void>; remove(userId, key): Promise<void> }`; `runIdempotent(store, ctx: { userId: string; key: string; route: string; now: Date }, handler: () => Promise<{ status: number; body: unknown }>): Promise<{ replayed: boolean; status: number; body: unknown } | { conflict: "in_progress" | "route_mismatch" }>`.
- Produces (`index.ts`): `withIdempotency(req: Request, userId: string, route: string, handler: () => Promise<Response>): Promise<Response>`. No header: runs the handler. Bad key: 400 `{"error":"invalid_idempotency_key"}`. Replay: original status and body plus `Idempotent-Replay: true`. Same key still running: 409 `{"error":"request_in_progress"}` with `Retry-After: 1`. Same key on another route: 422 `{"error":"idempotency_key_reused"}`. Only 2xx results are stored; other results release the key so a retry runs again.
- Behavior: the row is claimed before the handler runs (status 0 = in flight); an in-flight row older than 60 s is treated as abandoned and reclaimed.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/idempotency/core.test.ts`:
```ts
import { describe, expect, it, vi } from "vitest"
import {
  IN_FLIGHT_STALE_MS,
  isValidKey,
  runIdempotent,
  type IdempotencyStore,
  type StoredKey,
} from "@/lib/idempotency/core"

function memoryStore() {
  const rows = new Map<string, StoredKey>()
  const k = (u: string, key: string) => `${u}|${key}`
  const store: IdempotencyStore = {
    async insert(userId, key, route, now) {
      if (rows.has(k(userId, key))) return false
      rows.set(k(userId, key), {
        route,
        responseStatus: 0,
        responseBody: {},
        createdAt: now,
      })
      return true
    },
    async find(userId, key) {
      return rows.get(k(userId, key)) ?? null
    },
    async complete(userId, key, status, body) {
      const r = rows.get(k(userId, key))
      if (r) rows.set(k(userId, key), { ...r, responseStatus: status, responseBody: body })
    },
    async remove(userId, key) {
      rows.delete(k(userId, key))
    },
  }
  return { store, rows, k }
}

const ctx = (now = new Date("2026-09-30T10:00:00Z"), over = {}) => ({
  userId: "u1",
  key: "key-12345678",
  route: "tasks:create",
  now,
  ...over,
})

describe("isValidKey", () => {
  it("accepts uuid-like keys and rejects bad ones", () => {
    expect(isValidKey("b3f1c1d2-8a4e-4f3a-9c1d-2e5f6a7b8c9d")).toBe(true)
    expect(isValidKey("abcd1234")).toBe(true)
    expect(isValidKey("short")).toBe(false)
    expect(isValidKey("has space in it")).toBe(false)
    expect(isValidKey("a".repeat(129))).toBe(false)
    expect(isValidKey("")).toBe(false)
  })
})

describe("runIdempotent", () => {
  it("runs the handler once and replays the stored response", async () => {
    const { store } = memoryStore()
    const handler = vi.fn(async () => ({ status: 201, body: { id: "t1" } }))
    const first = await runIdempotent(store, ctx(), handler)
    const second = await runIdempotent(store, ctx(), handler)
    expect(first).toEqual({ replayed: false, status: 201, body: { id: "t1" } })
    expect(second).toEqual({ replayed: true, status: 201, body: { id: "t1" } })
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it("does not store failures, so a retry runs the handler again", async () => {
    const { store } = memoryStore()
    const handler = vi
      .fn<() => Promise<{ status: number; body: unknown }>>()
      .mockResolvedValueOnce({ status: 500, body: { error: "boom" } })
      .mockResolvedValueOnce({ status: 201, body: { id: "t2" } })
    await runIdempotent(store, ctx(), handler)
    const retry = await runIdempotent(store, ctx(), handler)
    expect(retry).toEqual({ replayed: false, status: 201, body: { id: "t2" } })
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it("releases the key and rethrows when the handler throws", async () => {
    const { store, rows, k } = memoryStore()
    const handler = vi.fn(async () => {
      throw new Error("db down")
    })
    await expect(runIdempotent(store, ctx(), handler)).rejects.toThrow("db down")
    expect(rows.has(k("u1", "key-12345678"))).toBe(false)
  })

  it("reports in_progress while another request holds the key", async () => {
    const { store } = memoryStore()
    const now = new Date("2026-09-30T10:00:00Z")
    await store.insert("u1", "key-12345678", "tasks:create", now)
    const handler = vi.fn(async () => ({ status: 201, body: {} }))
    const out = await runIdempotent(store, ctx(new Date(now.getTime() + 5_000)), handler)
    expect(out).toEqual({ conflict: "in_progress" })
    expect(handler).not.toHaveBeenCalled()
  })

  it("reclaims an abandoned in-flight key after the stale window", async () => {
    const { store } = memoryStore()
    const t0 = new Date("2026-09-30T10:00:00Z")
    await store.insert("u1", "key-12345678", "tasks:create", t0)
    const handler = vi.fn(async () => ({ status: 201, body: { id: "t3" } }))
    const out = await runIdempotent(
      store,
      ctx(new Date(t0.getTime() + IN_FLIGHT_STALE_MS + 1)),
      handler
    )
    expect(out).toEqual({ replayed: false, status: 201, body: { id: "t3" } })
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it("refuses the same key on a different route", async () => {
    const { store } = memoryStore()
    await runIdempotent(store, ctx(), async () => ({ status: 201, body: { id: "t1" } }))
    const other = await runIdempotent(
      store,
      ctx(new Date("2026-09-30T10:00:01Z"), { route: "notes:create" }),
      async () => ({ status: 201, body: {} })
    )
    expect(other).toEqual({ conflict: "route_mismatch" })
  })

  it("scopes keys per user", async () => {
    const { store } = memoryStore()
    const handler = vi.fn(async () => ({ status: 201, body: {} }))
    await runIdempotent(store, ctx(), handler)
    await runIdempotent(store, ctx(new Date("2026-09-30T10:00:01Z"), { userId: "u2" }), handler)
    expect(handler).toHaveBeenCalledTimes(2)
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "FAIL|Cannot find|passed|failed"`
Expected: FAIL, cannot find `@/lib/idempotency/core`.

- [ ] **Step 3: Implement the core**

Create `frontend/src/lib/idempotency/core.ts`:
```ts
// Replay protection for writes the native apps queue while offline. A queued
// action carries an Idempotency-Key; if the request is retried (dropped
// connection, app killed mid-send) the server returns the first result instead
// of creating a duplicate.
//
// Pure and store-injected so the state machine can be tested without a
// database. The Prisma-backed store and the Next.js wrapper are in index.ts.

export const KEY_PATTERN = /^[A-Za-z0-9_-]{8,128}$/

/** A row still marked in flight after this long belongs to a crashed request
 *  and may be taken over. */
export const IN_FLIGHT_STALE_MS = 60_000

export function isValidKey(key: string): boolean {
  return KEY_PATTERN.test(key)
}

export type StoredKey = {
  route: string
  /** 0 while the first request is still running. */
  responseStatus: number
  responseBody: unknown
  createdAt: Date
}

export interface IdempotencyStore {
  /** Insert an in-flight row; false if (userId, key) already exists. */
  insert(userId: string, key: string, route: string, now: Date): Promise<boolean>
  find(userId: string, key: string): Promise<StoredKey | null>
  complete(userId: string, key: string, status: number, body: unknown): Promise<void>
  remove(userId: string, key: string): Promise<void>
}

export type IdempotentOutcome =
  | { replayed: boolean; status: number; body: unknown }
  | { conflict: "in_progress" | "route_mismatch" }

export async function runIdempotent(
  store: IdempotencyStore,
  ctx: { userId: string; key: string; route: string; now: Date },
  handler: () => Promise<{ status: number; body: unknown }>
): Promise<IdempotentOutcome> {
  const { userId, key, route, now } = ctx

  let claimed = await store.insert(userId, key, route, now)
  if (!claimed) {
    const row = await store.find(userId, key)
    if (!row) {
      // Released between our insert and our read; try once more.
      claimed = await store.insert(userId, key, route, now)
      if (!claimed) return { conflict: "in_progress" }
    } else if (row.route !== route) {
      return { conflict: "route_mismatch" }
    } else if (row.responseStatus !== 0) {
      return { replayed: true, status: row.responseStatus, body: row.responseBody }
    } else if (now.getTime() - row.createdAt.getTime() > IN_FLIGHT_STALE_MS) {
      await store.remove(userId, key)
      claimed = await store.insert(userId, key, route, now)
      if (!claimed) return { conflict: "in_progress" }
    } else {
      return { conflict: "in_progress" }
    }
  }

  try {
    const result = await handler()
    if (result.status >= 200 && result.status < 300) {
      await store.complete(userId, key, result.status, result.body)
    } else {
      // Only successes are worth replaying; let the client retry a failure.
      await store.remove(userId, key)
    }
    return { replayed: false, status: result.status, body: result.body }
  } catch (err) {
    await store.remove(userId, key)
    throw err
  }
}
```

- [ ] **Step 4: Implement the wrapper**

Create `frontend/src/lib/idempotency/index.ts`:
```ts
import { NextResponse } from "next/server"
import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import {
  isValidKey,
  runIdempotent,
  type IdempotencyStore,
} from "@/lib/idempotency/core"

const store: IdempotencyStore = {
  async insert(userId, key, route, now) {
    try {
      await prisma.idempotencyKey.create({
        data: {
          userId,
          key,
          route,
          responseStatus: 0,
          responseBody: {},
          createdAt: now,
        },
      })
      return true
    } catch (err) {
      if ((err as { code?: string }).code === "P2002") return false
      throw err
    }
  },
  async find(userId, key) {
    const row = await prisma.idempotencyKey.findUnique({
      where: { userId_key: { userId, key } },
    })
    return row
      ? {
          route: row.route,
          responseStatus: row.responseStatus,
          responseBody: row.responseBody,
          createdAt: row.createdAt,
        }
      : null
  },
  async complete(userId, key, status, body) {
    await prisma.idempotencyKey.updateMany({
      where: { userId, key },
      data: {
        responseStatus: status,
        responseBody: body as Prisma.InputJsonValue,
      },
    })
  },
  async remove(userId, key) {
    await prisma.idempotencyKey.deleteMany({ where: { userId, key } })
  },
}

/**
 * Wrap a create handler so a retried request with the same Idempotency-Key
 * returns the first response. Without the header, or for requests that fail,
 * behavior is unchanged.
 *
 * `route` names the operation ("tasks:create"); reusing a key on a different
 * operation is rejected rather than silently replaying the wrong result.
 */
export async function withIdempotency(
  req: Request,
  userId: string,
  route: string,
  handler: () => Promise<Response>
): Promise<Response> {
  const raw = req.headers.get("Idempotency-Key")
  if (raw === null) return handler()

  const key = raw.trim()
  if (!isValidKey(key)) {
    return NextResponse.json({ error: "invalid_idempotency_key" }, { status: 400 })
  }

  let original: Response | undefined
  const outcome = await runIdempotent(
    store,
    { userId, key, route, now: new Date() },
    async () => {
      const res = await handler()
      original = res
      const body = await res.clone().json().catch(() => null)
      return { status: res.status, body: body ?? {} }
    }
  )

  if ("conflict" in outcome) {
    if (outcome.conflict === "route_mismatch") {
      return NextResponse.json({ error: "idempotency_key_reused" }, { status: 422 })
    }
    return NextResponse.json(
      { error: "request_in_progress" },
      { status: 409, headers: { "Retry-After": "1" } }
    )
  }
  if (outcome.replayed) {
    return NextResponse.json(outcome.body, {
      status: outcome.status,
      headers: { "Idempotent-Replay": "true" },
    })
  }
  return original ?? NextResponse.json(outcome.body, { status: outcome.status })
}
```

- [ ] **Step 5: Run the tests to verify GREEN**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "✓|FAIL|passed|failed"`
Expected: `core.test.ts` passes (8 tests), everything else still passes.

- [ ] **Step 6: Wire the tasks route**

In `frontend/src/app/api/tasks/route.ts`:

a) Add the import after the existing imports: `import { withIdempotency } from "@/lib/idempotency"`.

b) Replace this exact block (it appears once, in `POST`):
```ts
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = TaskBody.safeParse(raw)
```
with:
```ts
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "tasks:create", () =>
    createTask(req, userId)
  )
}

async function createTask(req: Request, userId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = TaskBody.safeParse(raw)
```
The remainder of the old `POST` body (ownership check, `prisma.task.create`, `return NextResponse.json(task, { status: 201 })`) and its closing brace now belong to `createTask` unchanged.

- [ ] **Step 7: Wire the notes route**

In `frontend/src/app/api/notes/route.ts`: add `import { withIdempotency } from "@/lib/idempotency"`, then replace this exact block (once, in `POST`):
```ts
  if (!limit.allowed) return rateLimitResponse(limit)

  let body: z.infer<typeof NoteBody> = {}
```
with:
```ts
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "notes:create", () =>
    createNote(req, userId)
  )
}

async function createNote(req: Request, userId: string) {
  let body: z.infer<typeof NoteBody> = {}
```

- [ ] **Step 8: Wire the attendance route**

In `frontend/src/app/api/attendance/route.ts`: add `import { withIdempotency } from "@/lib/idempotency"`, then replace this exact block (once, in `POST`):
```ts
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = MarkBody.safeParse(raw)
```
with:
```ts
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "attendance:mark", () =>
    markAttendance(req, userId)
  )
}

async function markAttendance(req: Request, userId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = MarkBody.safeParse(raw)
```

- [ ] **Step 9: Verify types, lint, tests, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2 && npm run test -w frontend 2>&1 | grep -E "passed|failed"
grep -n "withIdempotency\|async function create\|async function mark" frontend/src/app/api/tasks/route.ts frontend/src/app/api/notes/route.ts frontend/src/app/api/attendance/route.ts
git add frontend/src/lib/idempotency frontend/src/app/api/tasks/route.ts frontend/src/app/api/notes/route.ts frontend/src/app/api/attendance/route.ts
git commit -m "feat(api): Idempotency-Key replay protection on task, note, attendance creates

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Expected: tsc silent (if it reports "Not all code paths return a value" or an unused `userId`, the block replacement in Step 6/7/8 was applied incorrectly), lint clean, tests pass, grep shows one `withIdempotency` call and one helper function per route.

---

### Task 7: Account deletion

**Files:**
- Create: `frontend/src/lib/account-deletion.ts`
- Test: `frontend/src/lib/account-deletion.test.ts`
- Modify: `frontend/src/lib/auth/api-auth.ts` (export `invalidateUserCache`, fix the stale comment)
- Modify: `frontend/src/app/api/user/me/route.ts` (add `DELETE`)

**Interfaces:**
- Produces (`account-deletion.ts`): `DeleteBody` (Zod, `.strict()`, `{ confirm: "DELETE" }`); `STORAGE_BUCKET = "scholr-files"`; `storagePrefixes(userId: string): string[]` (the five per-user prefixes: `${userId}`, `community/${userId}`, `pyq/${userId}`, `lectures/${userId}`, `ocr/${userId}`); `interface ObjectStorage { list(prefix: string, opts: { limit: number; offset: number }): Promise<{ name: string }[]>; remove(paths: string[]): Promise<void> }`; `removeUserObjects(storage: ObjectStorage, userId: string, pageSize?: number): Promise<number>` returns the number of objects removed.
- Produces (`api-auth.ts`): `invalidateUserCache(clerkId: string): void`.
- Produces route: `DELETE /api/user/me` body `{ "confirm": "DELETE" }`. Order: storage objects, database (cascades every user table), cache invalidation, Clerk identity. Success: `200 {"ok":true,"activeSubscription":boolean}`. Failures: `400 {"error":"confirm_required"}`, `500 {"error":"storage_cleanup_failed"}` (nothing deleted yet, safe to retry), `500 {"error":"identity_delete_failed"}` (data already deleted; retrying recreates an empty row and finishes). The Clerk `user.deleted` webhook already runs `prisma.user.deleteMany` by `clerkId`, so a later webhook is harmless.
- Deliberate deviation from the spec text: the database delete runs before the Clerk delete (spec listed Clerk first). Reason: once the Clerk user is gone the caller can no longer authenticate, so a failed database delete afterwards would be unretryable; the reverse order is retryable at every step.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/lib/account-deletion.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import {
  DeleteBody,
  removeUserObjects,
  storagePrefixes,
  type ObjectStorage,
} from "@/lib/account-deletion"

describe("DeleteBody", () => {
  it("requires the exact confirmation and nothing else", () => {
    expect(DeleteBody.safeParse({ confirm: "DELETE" }).success).toBe(true)
    expect(DeleteBody.safeParse({ confirm: "delete" }).success).toBe(false)
    expect(DeleteBody.safeParse({}).success).toBe(false)
    expect(DeleteBody.safeParse({ confirm: "DELETE", userId: "x" }).success).toBe(false)
  })
})

describe("storagePrefixes", () => {
  it("covers every place the API writes per-user objects", () => {
    expect(storagePrefixes("u1")).toEqual([
      "u1",
      "community/u1",
      "pyq/u1",
      "lectures/u1",
      "ocr/u1",
    ])
  })
})

function fakeStorage(files: string[]) {
  const store = new Set(files)
  const removed: string[][] = []
  const storage: ObjectStorage = {
    async list(prefix, { limit, offset }) {
      const names = [...store]
        .filter((p) => p.startsWith(`${prefix}/`))
        .map((p) => p.slice(prefix.length + 1))
        .sort()
      return names.slice(offset, offset + limit).map((name) => ({ name }))
    },
    async remove(paths) {
      removed.push(paths)
      for (const p of paths) store.delete(p)
    },
  }
  return { storage, store, removed }
}

describe("removeUserObjects", () => {
  it("removes objects under every prefix and reports the count", async () => {
    const { storage, store } = fakeStorage([
      "u1/1-a.pdf",
      "u1/2-b.png",
      "ocr/u1/3-c.jpg",
      "pyq/u1/4-d.pdf",
      "u2/9-other.pdf",
    ])
    const count = await removeUserObjects(storage, "u1")
    expect(count).toBe(4)
    expect([...store]).toEqual(["u2/9-other.pdf"])
  })

  it("pages through more objects than one page holds, in batches", async () => {
    const files = Array.from({ length: 250 }, (_, i) => `u1/${String(i).padStart(3, "0")}-f`)
    const { storage, store, removed } = fakeStorage(files)
    const count = await removeUserObjects(storage, "u1", 100)
    expect(count).toBe(250)
    expect(store.size).toBe(0)
    expect(removed.every((batch) => batch.length <= 100)).toBe(true)
  })

  it("never touches another user's prefix", async () => {
    const { storage, store } = fakeStorage(["u1x/1-a", "u10/2-b", "u1/3-c"])
    await removeUserObjects(storage, "u1")
    expect([...store].sort()).toEqual(["u10/2-b", "u1x/1-a"])
  })

  it("throws instead of looping forever when removal makes no progress", async () => {
    const storage: ObjectStorage = {
      async list() {
        return [{ name: "stuck" }]
      },
      async remove() {
        /* silently does nothing */
      },
    }
    await expect(removeUserObjects(storage, "u1")).rejects.toThrow(/no progress/i)
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "FAIL|Cannot find|passed|failed"`
Expected: FAIL, cannot find `@/lib/account-deletion`.

- [ ] **Step 3: Implement**

Create `frontend/src/lib/account-deletion.ts`:
```ts
import { z } from "zod"

// Everything needed to delete an account from the storage side. The route
// handler calls removeUserObjects, deletes the database row (which cascades
// every user-owned table), then removes the Clerk identity.

export const DeleteBody = z.object({ confirm: z.literal("DELETE") }).strict()

export const STORAGE_BUCKET = "scholr-files"

/** Every prefix the API writes a user's objects under (see files, community,
 *  pyq/papers, ai/transcribe and ai/ocr routes). */
export function storagePrefixes(userId: string): string[] {
  return [
    userId,
    `community/${userId}`,
    `pyq/${userId}`,
    `lectures/${userId}`,
    `ocr/${userId}`,
  ]
}

export interface ObjectStorage {
  list(
    prefix: string,
    opts: { limit: number; offset: number }
  ): Promise<{ name: string }[]>
  remove(paths: string[]): Promise<void>
}

/**
 * Delete every object the user owns. Lists from offset 0 each time (removing
 * shifts the listing), and fails loudly if a removal makes no progress rather
 * than looping forever.
 */
export async function removeUserObjects(
  storage: ObjectStorage,
  userId: string,
  pageSize = 100
): Promise<number> {
  let removed = 0
  for (const prefix of storagePrefixes(userId)) {
    let previous = ""
    for (;;) {
      const page = await storage.list(prefix, { limit: pageSize, offset: 0 })
      if (page.length === 0) break

      const signature = page.map((o) => o.name).join("|")
      if (signature === previous) {
        throw new Error(`Storage removal made no progress under "${prefix}"`)
      }
      previous = signature

      await storage.remove(page.map((o) => `${prefix}/${o.name}`))
      removed += page.length
    }
  }
  return removed
}
```

- [ ] **Step 4: Verify GREEN**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "✓|FAIL|passed|failed"`
Expected: `account-deletion` tests pass (7 tests).

- [ ] **Step 5: Add cache invalidation**

In `frontend/src/lib/auth/api-auth.ts`:

a) Replace the comment sentence in the cache header
```
// → userId mapping is stable (the user row is created once and never
// deleted), so we cache it aggressively with a 5-minute TTL.  This
```
with
```
// → userId mapping is stable (the row is created once; the only deletion path
// is DELETE /api/user/me, which calls invalidateUserCache), so we cache it
// aggressively with a 5-minute TTL.  This
```
b) Add after the `cacheSet` function:
```ts
// Called after an account is deleted so this instance stops serving the dead
// user id. Other serverless instances expire their copy within the TTL; a
// request that races it fails on a foreign-key error rather than leaking data.
export function invalidateUserCache(clerkId: string): void {
  userCache.delete(clerkId)
}
```

- [ ] **Step 6: Add the DELETE handler**

In `frontend/src/app/api/user/me/route.ts`:

a) Extend the imports: change
```ts
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
```
to
```ts
import {
  getOrCreateCurrentUser,
  invalidateUserCache,
  serviceConfigured,
} from "@/lib/auth/api-auth"
```
and add
```ts
import { auth, clerkClient } from "@clerk/nextjs/server"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"
import {
  DeleteBody,
  removeUserObjects,
  STORAGE_BUCKET,
} from "@/lib/account-deletion"
```
b) Append at the end of the file:
```ts
// DELETE /api/user/me — permanently delete the account and everything in it.
//
// Required for App Store review (in-app account deletion). Order matters:
//   1. storage objects   — nothing else references them once the rows are gone
//   2. database row      — cascades every user-owned table
//   3. Clerk identity    — last, because after this the caller can no longer
//                          authenticate, so it must be the final step
// Steps 1 and 2 are safe to repeat. If step 3 fails the data is already gone;
// retrying signs in again, recreates an empty row, and finishes the job.
// (The Clerk user.deleted webhook also runs deleteMany by clerkId, harmlessly.)
export async function DELETE(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }
  const user = await getOrCreateCurrentUser()
  const { userId: clerkId } = await auth()
  if (!user || !clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:user-me:delete`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "confirm_required" }, { status: 400 })
  }
  if (!DeleteBody.safeParse(raw).success) {
    return NextResponse.json({ error: "confirm_required" }, { status: 400 })
  }

  // Read before deleting: the cascade removes the subscription row too. The
  // apps use this to tell the user a paid plan needs cancelling separately
  // (the payment phase is not built yet).
  const sub = await prisma.subscription.findUnique({
    where: { userId: user.id },
    select: { plan: true, status: true },
  })
  const activeSubscription = Boolean(
    sub &&
      sub.plan === "PRO" &&
      ["ACTIVE", "TRIALING", "PAST_DUE"].includes(sub.status)
  )

  try {
    const bucket = createServerSupabaseClient().storage.from(STORAGE_BUCKET)
    await removeUserObjects(
      {
        async list(prefix, opts) {
          const { data, error } = await bucket.list(prefix, opts)
          if (error) throw error
          return (data ?? []).map((o) => ({ name: o.name }))
        },
        async remove(paths) {
          const { error } = await bucket.remove(paths)
          if (error) throw error
        },
      },
      user.id
    )
  } catch (err) {
    console.error("[account-delete] storage cleanup failed:", err)
    return NextResponse.json({ error: "storage_cleanup_failed" }, { status: 500 })
  }

  await prisma.user.deleteMany({ where: { id: user.id } })
  invalidateUserCache(clerkId)

  try {
    const client = await clerkClient()
    await client.users.deleteUser(clerkId)
  } catch (err) {
    console.error("[account-delete] Clerk delete failed:", err)
    return NextResponse.json({ error: "identity_delete_failed" }, { status: 500 })
  }

  return NextResponse.json({ ok: true, activeSubscription })
}
```

- [ ] **Step 7: Verify and commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2 && npm run test -w frontend 2>&1 | grep -E "passed|failed"
git add frontend/src/lib/account-deletion.ts frontend/src/lib/account-deletion.test.ts frontend/src/lib/auth/api-auth.ts frontend/src/app/api/user/me/route.ts
git commit -m "feat(api): in-app account deletion (DELETE /api/user/me)

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Expected: tsc silent, lint clean, tests pass. Note for later review: deleting the account also deletes the user's community uploads (`community/{id}/` objects and `CommunityFile` rows cascade); this is intended for privacy.

---

### Task 8: `sync` rate tier

**Files:**
- Modify: `frontend/src/lib/auth/rate-limit.ts` (add the tier)
- Modify (mechanical replace): the 18 GET-only read handlers listed in Step 2

**Interfaces:**
- Produces: `RATE_LIMITS.sync = { limit: 120, windowMs: 60_000 }`, used by read endpoints the native apps hit in bursts on launch and after reconnect.

- [ ] **Step 1: Add the tier**

In `frontend/src/lib/auth/rate-limit.ts`, inside `RATE_LIMITS`, add after the `read` line:
```ts
  sync: { limit: 120, windowMs: 60_000 }, // native app launch/reconnect refetch bursts and widget refreshes
```

- [ ] **Step 2: Switch the launch-burst reads to it**

Run:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde/frontend/src/app/api
FILES="subjects/route.ts tasks/route.ts notes/route.ts files/route.ts class-slots/route.ts attendance/route.ts attendance/summary/route.ts attendance/day/route.ts attendance/unmarked/route.ts marks/route.ts grade-scales/route.ts assessments/route.ts digest/route.ts user/me/route.ts community/route.ts pyq/papers/route.ts search/route.ts schedule/route.ts"
for f in $FILES; do sed -i '' 's/RATE_LIMITS\.read\.limit/RATE_LIMITS.sync.limit/; s/RATE_LIMITS\.read\.windowMs/RATE_LIMITS.sync.windowMs/' "$f"; done
grep -c "RATE_LIMITS.sync" $FILES | tr '\n' ' '; echo; grep -n "RATE_LIMITS.read" $FILES
```
Expected: every file reports `2` occurrences of `RATE_LIMITS.sync`, and the final `grep` prints nothing. If a file still shows `RATE_LIMITS.read`, it has a second read handler; open it and switch that one too only if it is also a launch-time list endpoint.

- [ ] **Step 3: Verify and commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2
git add frontend/src/lib/auth/rate-limit.ts frontend/src/app/api
git commit -m "feat(api): sync rate tier for native launch and reconnect bursts

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git show --stat HEAD | tail -25
```
Expected: tsc and lint clean; the commit touches `rate-limit.ts` plus exactly the 18 route files.

---

### Task 9: Widget endpoint

**Files:**
- Create: `frontend/src/lib/widget/today.ts`
- Test: `frontend/src/lib/widget/today.test.ts`
- Create: `frontend/src/app/api/widget/today/route.ts`

**Interfaces:**
- Produces (`today.ts`): `type WidgetClass = { id: string; startTime: string; endTime: string; subject: string; room: string | null }`; `type WidgetMargin = { subject: string; sentence: string; state: "safe" | "caution" | "critical" | "none" }`; `type WidgetTask = { id: string; title: string; dueAt: string; overdue: boolean }`; `type WidgetPayload = { date: string; nextClass: WidgetClass | null; classes: WidgetClass[]; margins: WidgetMargin[]; tasks: WidgetTask[] }`; `MAX_MARGINS = 3`; `MAX_TASKS = 5`; `nextClassFrom(classes: WidgetClass[], nowMinutes: number): WidgetClass | null` (first class that has not ended yet); `tightestMargins(summaries: SubjectSummary[], subjectIds: Set<string>): WidgetMargin[]` (critical, caution, safe, none; lowest percentage first within a state; capped at 3); `buildWidgetPayload(input: { date: string; nowMinutes: number; now: Date; slots: TodaySlot[]; summaries: SubjectSummary[]; tasks: { id: string; title: string; dueAt: Date }[] }): WidgetPayload`; `etagFor(payload: WidgetPayload): string`; `matchesEtag(ifNoneMatch: string | null, etag: string): boolean`.
- Produces route: `GET /api/widget/today`, rate tier `sync`. Sends `ETag` and `Cache-Control: private, max-age=60`; `If-None-Match` matching the current ETag returns `304` with no body.
- Consumes: `TodaySlot`, `loadTodaySlots` (Task 2); `SubjectSummary`, `loadSubjectSummaries` (Task 3); `localMinutes`, `parseHm` (Task 4).

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/widget/today.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import {
  buildWidgetPayload,
  etagFor,
  matchesEtag,
  nextClassFrom,
  tightestMargins,
  MAX_MARGINS,
  MAX_TASKS,
  type WidgetClass,
} from "@/lib/widget/today"
import type { SubjectSummary } from "@/lib/attendance/subject-summaries"
import type { TodaySlot } from "@/lib/schedule/today-slots"

const cls = (id: string, start: string, end: string): WidgetClass => ({
  id,
  startTime: start,
  endTime: end,
  subject: id,
  room: null,
})

describe("nextClassFrom", () => {
  const classes = [cls("a", "09:00", "10:00"), cls("b", "11:00", "12:00")]
  it("returns the class in progress or the next to start", () => {
    expect(nextClassFrom(classes, 8 * 60)?.id).toBe("a")
    expect(nextClassFrom(classes, 9 * 60 + 30)?.id).toBe("a")
    expect(nextClassFrom(classes, 10 * 60 + 30)?.id).toBe("b")
  })
  it("returns null when the day is over or empty", () => {
    expect(nextClassFrom(classes, 13 * 60)).toBeNull()
    expect(nextClassFrom([], 0)).toBeNull()
  })
})

const summary = (
  id: string,
  state: SubjectSummary["summary"]["state"],
  pct: number | null
): SubjectSummary => ({
  subjectId: id,
  name: id.toUpperCase(),
  sentence: `${id} sentence`,
  summary: {
    attended: 0,
    total: 0,
    percentage: pct,
    requiredPct: 75,
    canBunk: 0,
    mustAttend: 0,
    state,
  },
})

describe("tightestMargins", () => {
  it("orders critical, caution, safe, none and lowest percentage first", () => {
    const out = tightestMargins(
      [
        summary("safe1", "safe", 95),
        summary("crit2", "critical", 70),
        summary("crit1", "critical", 60),
        summary("caut", "caution", 78),
        summary("none", "none", null),
      ],
      new Set(["safe1", "crit2", "crit1", "caut", "none"])
    )
    expect(out.map((m) => m.subject)).toEqual(["CRIT1", "CRIT2", "CAUT"])
    expect(out).toHaveLength(MAX_MARGINS)
    expect(out[0]).toEqual({
      subject: "CRIT1",
      sentence: "crit1 sentence",
      state: "critical",
    })
  })
  it("only includes subjects that have a class today", () => {
    const out = tightestMargins(
      [summary("a", "critical", 50), summary("b", "safe", 90)],
      new Set(["b"])
    )
    expect(out.map((m) => m.subject)).toEqual(["B"])
  })
})

const slot = (over: Partial<TodaySlot> = {}): TodaySlot => ({
  id: "s1",
  startTime: "10:00",
  endTime: "11:00",
  room: "B204",
  subjectId: "sub1",
  subjectName: "Data Structures",
  cancelled: false,
  ...over,
})

describe("buildWidgetPayload", () => {
  const now = new Date("2026-09-30T04:30:00Z")
  const base = {
    date: "2026-09-30",
    nowMinutes: 600,
    now,
    slots: [slot()],
    summaries: [summary("sub1", "safe", 90)],
    tasks: [] as { id: string; title: string; dueAt: Date }[],
  }

  it("lists today's classes and picks the next one", () => {
    const p = buildWidgetPayload(base)
    expect(p.date).toBe("2026-09-30")
    expect(p.classes).toEqual([
      {
        id: "s1",
        startTime: "10:00",
        endTime: "11:00",
        subject: "Data Structures",
        room: "B204",
      },
    ])
    expect(p.nextClass?.id).toBe("s1")
  })
  it("drops cancelled classes", () => {
    const p = buildWidgetPayload({ ...base, slots: [slot({ cancelled: true })] })
    expect(p.classes).toEqual([])
    expect(p.nextClass).toBeNull()
  })
  it("includes overdue and next-24h tasks, oldest first, capped", () => {
    const mk = (id: string, offsetMin: number) => ({
      id,
      title: id,
      dueAt: new Date(now.getTime() + offsetMin * 60_000),
    })
    const tasks = [
      mk("late", -120),
      mk("soon", 60),
      mk("tomorrow", 23 * 60),
      mk("far", 30 * 60),
      ...Array.from({ length: 8 }, (_, i) => mk(`x${i}`, 120 + i)),
    ]
    const p = buildWidgetPayload({ ...base, tasks })
    expect(p.tasks[0]).toMatchObject({ id: "late", overdue: true })
    expect(p.tasks.find((t) => t.id === "far")).toBeUndefined()
    expect(p.tasks).toHaveLength(MAX_TASKS)
  })
})

describe("etag helpers", () => {
  const payload = {
    date: "2026-09-30",
    nextClass: null,
    classes: [],
    margins: [],
    tasks: [],
  }
  it("is stable for equal payloads and changes when content changes", () => {
    expect(etagFor(payload)).toBe(etagFor({ ...payload }))
    expect(etagFor(payload)).not.toBe(etagFor({ ...payload, date: "2026-10-01" }))
    expect(etagFor(payload)).toMatch(/^"[0-9a-f]{32}"$/)
  })
  it("matches If-None-Match values", () => {
    const tag = etagFor(payload)
    expect(matchesEtag(tag, tag)).toBe(true)
    expect(matchesEtag(`W/${tag}`, tag)).toBe(true)
    expect(matchesEtag(`"other", ${tag}`, tag)).toBe(true)
    expect(matchesEtag("*", tag)).toBe(true)
    expect(matchesEtag('"other"', tag)).toBe(false)
    expect(matchesEtag(null, tag)).toBe(false)
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "FAIL|Cannot find|passed|failed"`
Expected: FAIL, cannot find `@/lib/widget/today`.

- [ ] **Step 3: Implement the builder**

Create `frontend/src/lib/widget/today.ts`:
```ts
import { createHash } from "node:crypto"
import type { SubjectSummary } from "@/lib/attendance/subject-summaries"
import type { TodaySlot } from "@/lib/schedule/today-slots"
import { parseHm } from "@/lib/notifications/reminders"

// The compact payload the home-screen widgets render (iOS WidgetKit, Android
// Glance). Small on purpose: widgets refresh often and on a budget.

export const MAX_MARGINS = 3
export const MAX_TASKS = 5
const DAY_MS = 86_400_000

export type WidgetClass = {
  id: string
  startTime: string
  endTime: string
  subject: string
  room: string | null
}
export type WidgetMargin = {
  subject: string
  sentence: string
  state: "safe" | "caution" | "critical" | "none"
}
export type WidgetTask = {
  id: string
  title: string
  dueAt: string
  overdue: boolean
}
export type WidgetPayload = {
  date: string
  nextClass: WidgetClass | null
  classes: WidgetClass[]
  margins: WidgetMargin[]
  tasks: WidgetTask[]
}

/** The class in progress, or the next one to start; null once the day is done. */
export function nextClassFrom(
  classes: WidgetClass[],
  nowMinutes: number
): WidgetClass | null {
  return classes.find((c) => parseHm(c.endTime) > nowMinutes) ?? null
}

const STATE_ORDER: Record<WidgetMargin["state"], number> = {
  critical: 0,
  caution: 1,
  safe: 2,
  none: 3,
}

/** The subjects the student should worry about most, among those with a class
 *  today: worst state first, then lowest percentage. */
export function tightestMargins(
  summaries: SubjectSummary[],
  subjectIds: Set<string>
): WidgetMargin[] {
  return summaries
    .filter((s) => subjectIds.has(s.subjectId))
    .sort(
      (a, b) =>
        STATE_ORDER[a.summary.state] - STATE_ORDER[b.summary.state] ||
        (a.summary.percentage ?? 101) - (b.summary.percentage ?? 101)
    )
    .slice(0, MAX_MARGINS)
    .map((s) => ({
      subject: s.name,
      sentence: s.sentence,
      state: s.summary.state,
    }))
}

export function buildWidgetPayload(input: {
  date: string
  nowMinutes: number
  now: Date
  slots: TodaySlot[]
  summaries: SubjectSummary[]
  tasks: { id: string; title: string; dueAt: Date }[]
}): WidgetPayload {
  const live = input.slots.filter((s) => !s.cancelled)
  const classes: WidgetClass[] = live.map((s) => ({
    id: s.id,
    startTime: s.startTime,
    endTime: s.endTime,
    subject: s.subjectName,
    room: s.room,
  }))

  const horizon = input.now.getTime() + DAY_MS
  const tasks: WidgetTask[] = input.tasks
    .filter((t) => t.dueAt.getTime() <= horizon)
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime())
    .slice(0, MAX_TASKS)
    .map((t) => ({
      id: t.id,
      title: t.title,
      dueAt: t.dueAt.toISOString(),
      overdue: t.dueAt.getTime() < input.now.getTime(),
    }))

  return {
    date: input.date,
    nextClass: nextClassFrom(classes, input.nowMinutes),
    classes,
    margins: tightestMargins(input.summaries, new Set(live.map((s) => s.subjectId))),
    tasks,
  }
}

/** A strong ETag over the payload. The payload holds no timestamp, so an
 *  unchanged day returns 304 and costs the widget almost nothing. */
export function etagFor(payload: WidgetPayload): string {
  const hash = createHash("sha1").update(JSON.stringify(payload)).digest("hex")
  return `"${hash.slice(0, 32)}"`
}

export function matchesEtag(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false
  if (ifNoneMatch.trim() === "*") return true
  return ifNoneMatch
    .split(",")
    .map((t) => t.trim().replace(/^W\//, ""))
    .includes(etag)
}
```

- [ ] **Step 4: Verify GREEN**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "✓|FAIL|passed|failed"`
Expected: `widget/today` tests pass (about 10).

- [ ] **Step 5: Write the route**

Create `frontend/src/app/api/widget/today/route.ts`:
```ts
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { loadTodaySlots } from "@/lib/schedule/today-slots"
import { loadSubjectSummaries } from "@/lib/attendance/subject-summaries"
import { localMinutes } from "@/lib/notifications/reminders"
import {
  buildWidgetPayload,
  etagFor,
  matchesEtag,
} from "@/lib/widget/today"

const DAY_MS = 86_400_000

// GET /api/widget/today — the small payload the home-screen widgets render.
// Conditional: send If-None-Match and an unchanged day answers 304.
export async function GET(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:widget-today:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const now = new Date()
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { timezone: true },
  })
  const timezone = profile?.timezone ?? "Asia/Kolkata"

  const [{ date, slots }, tasks] = await Promise.all([
    loadTodaySlots(userId, now, timezone),
    prisma.task.findMany({
      where: {
        userId,
        completed: false,
        dueAt: { not: null, lte: new Date(now.getTime() + DAY_MS) },
      },
      orderBy: { dueAt: "asc" },
      take: 20,
      select: { id: true, title: true, dueAt: true },
    }),
  ])

  const summaries = await loadSubjectSummaries(userId, [
    ...new Set(slots.map((s) => s.subjectId)),
  ])

  const payload = buildWidgetPayload({
    date,
    nowMinutes: localMinutes(now, timezone),
    now,
    slots,
    summaries,
    tasks: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      dueAt: t.dueAt as Date,
    })),
  })

  const etag = etagFor(payload)
  const headers = {
    ETag: etag,
    "Cache-Control": "private, max-age=60",
    Vary: "Authorization",
  }
  if (matchesEtag(req.headers.get("if-none-match"), etag)) {
    return new NextResponse(null, { status: 304, headers })
  }
  return NextResponse.json(payload, { headers })
}
```

- [ ] **Step 6: Verify and commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2 && npm run test -w frontend 2>&1 | grep -E "passed|failed"
git add frontend/src/lib/widget frontend/src/app/api/widget
git commit -m "feat(api): conditional widget payload endpoint

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Expected: tsc silent, lint clean, tests pass.

---

### Task 10: Study plan (Pro)

**Files:**
- Create: `frontend/src/lib/ai/study-plan.ts`
- Test: `frontend/src/lib/ai/study-plan.test.ts`
- Create: `frontend/src/app/api/ai/study-plan/route.ts`

**Interfaces:**
- Produces (`study-plan.ts`): `PLAN_HORIZON_DAYS = 28`; `PlanBody` (Zod `.strict()`: `subjectIds: string[]` 1..20, `examDates: { subjectId: string; date: "YYYY-MM-DD" }[]` 1..20, `hoursPerDay: int 1..12`, `startDate?: "YYYY-MM-DD"`); `addDaysStr(dateStr: string, n: number): string`; `validatePlanRequest(body: z.infer<typeof PlanBody>, today: string): { ok: true; startDate: string; endDate: string } | { ok: false; error: string }`; `type Interval = { start: number; end: number }`; `type CleanBlock = { date: string; startTime: string; endTime: string; label: string; subjectId: string | null }`; `sanitizePlan(raw: unknown, ctx: { startDate: string; endDate: string; subjectIds: Set<string>; busyByDate: Map<string, Interval[]>; maxMinutesPerDay: number }): { blocks: CleanBlock[]; dropped: number }`; `buildPlanPrompt(ctx: PromptContext): { system: string; user: string }`.
- Error strings from `validatePlanRequest`: `"start_in_past"`, `"exam_subject_not_selected"`, `"exam_out_of_range"`.
- Produces route: `POST /api/ai/study-plan`. Order of checks: signed in, Pro (`403 {"error":"pro_required"}`), burst limit, daily AI cap, global budget, body validation. Persists `ScheduleBlock` rows with `source: "AI_PLAN"`, replacing only AI_PLAN blocks in the plan's date range. Returns `{ blocks, dropped }`.
- Consumes: `isPro` from `@/lib/auth/plan-gate`; `generateJson`, `aiConfigured` from `@/lib/ai/client`; `checkAiLimit`, `checkGlobalAiBudget`, `logAiUsage`, `recordAiTokens` from `@/lib/ai/ai-rate-limit`; `loadSubjectSummaries` (Task 3); `slotAppliesOn` (Task 2); `dayOfWeekFor` (Task 2); `parseHm` (Task 4); `localDate` from digest.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/ai/study-plan.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import {
  PlanBody,
  addDaysStr,
  buildPlanPrompt,
  sanitizePlan,
  validatePlanRequest,
  type Interval,
} from "@/lib/ai/study-plan"

describe("addDaysStr", () => {
  it("adds days across month ends", () => {
    expect(addDaysStr("2026-09-30", 1)).toBe("2026-10-01")
    expect(addDaysStr("2026-09-30", 28)).toBe("2026-10-28")
  })
})

describe("PlanBody", () => {
  const ok = {
    subjectIds: ["s1"],
    examDates: [{ subjectId: "s1", date: "2026-10-10" }],
    hoursPerDay: 3,
  }
  it("accepts a valid request", () => {
    expect(PlanBody.safeParse(ok).success).toBe(true)
  })
  it("rejects unknown fields, bad hours and bad dates", () => {
    expect(PlanBody.safeParse({ ...ok, extra: 1 }).success).toBe(false)
    expect(PlanBody.safeParse({ ...ok, hoursPerDay: 0 }).success).toBe(false)
    expect(PlanBody.safeParse({ ...ok, hoursPerDay: 13 }).success).toBe(false)
    expect(
      PlanBody.safeParse({ ...ok, examDates: [{ subjectId: "s1", date: "10/10/2026" }] })
        .success
    ).toBe(false)
    expect(PlanBody.safeParse({ ...ok, subjectIds: [] }).success).toBe(false)
  })
})

describe("validatePlanRequest", () => {
  const body = {
    subjectIds: ["s1", "s2"],
    examDates: [
      { subjectId: "s1", date: "2026-10-10" },
      { subjectId: "s2", date: "2026-10-20" },
    ],
    hoursPerDay: 4,
  }
  it("defaults the start to today and ends on the last exam", () => {
    expect(validatePlanRequest(body, "2026-09-30")).toEqual({
      ok: true,
      startDate: "2026-09-30",
      endDate: "2026-10-20",
    })
  })
  it("rejects a start in the past", () => {
    expect(validatePlanRequest({ ...body, startDate: "2026-09-29" }, "2026-09-30")).toEqual({
      ok: false,
      error: "start_in_past",
    })
  })
  it("rejects an exam for a subject that was not selected", () => {
    expect(
      validatePlanRequest(
        { ...body, examDates: [{ subjectId: "zzz", date: "2026-10-10" }] },
        "2026-09-30"
      )
    ).toEqual({ ok: false, error: "exam_subject_not_selected" })
  })
  it("rejects exams before the start or past the 28-day horizon", () => {
    expect(
      validatePlanRequest(
        { ...body, examDates: [{ subjectId: "s1", date: "2026-09-29" }] },
        "2026-09-30"
      )
    ).toEqual({ ok: false, error: "exam_out_of_range" })
    expect(
      validatePlanRequest(
        { ...body, examDates: [{ subjectId: "s1", date: "2026-11-05" }] },
        "2026-09-30"
      )
    ).toEqual({ ok: false, error: "exam_out_of_range" })
  })
})

const block = (over: Record<string, unknown> = {}) => ({
  date: "2026-10-01",
  startTime: "18:00",
  endTime: "19:30",
  label: "Revise trees",
  subjectId: "s1",
  ...over,
})

function ctx(over: Partial<Parameters<typeof sanitizePlan>[1]> = {}) {
  return {
    startDate: "2026-09-30",
    endDate: "2026-10-10",
    subjectIds: new Set(["s1", "s2"]),
    busyByDate: new Map<string, Interval[]>(),
    maxMinutesPerDay: 180,
    ...over,
  }
}

describe("sanitizePlan", () => {
  it("keeps valid blocks, sorted by date then start", () => {
    const { blocks, dropped } = sanitizePlan(
      { blocks: [block({ startTime: "20:00", endTime: "21:00" }), block()] },
      ctx()
    )
    expect(dropped).toBe(0)
    expect(blocks.map((b) => b.startTime)).toEqual(["18:00", "20:00"])
  })
  it("drops malformed blocks and anything that is not an object list", () => {
    expect(sanitizePlan("nope", ctx())).toEqual({ blocks: [], dropped: 0 })
    const { blocks, dropped } = sanitizePlan(
      { blocks: [block(), { date: "x" }, null, 5] },
      ctx()
    )
    expect(blocks).toHaveLength(1)
    expect(dropped).toBe(3)
  })
  it("drops blocks outside the date range", () => {
    const { blocks } = sanitizePlan(
      { blocks: [block({ date: "2026-09-29" }), block({ date: "2026-10-11" })] },
      ctx()
    )
    expect(blocks).toEqual([])
  })
  it("drops blocks outside study hours, too short, too long, or reversed", () => {
    const { blocks } = sanitizePlan(
      {
        blocks: [
          block({ startTime: "05:00", endTime: "06:30" }),
          block({ startTime: "23:00", endTime: "23:45" }),
          block({ startTime: "18:00", endTime: "18:10" }),
          block({ startTime: "10:00", endTime: "14:00" }),
          block({ startTime: "19:00", endTime: "18:00" }),
        ],
      },
      ctx()
    )
    expect(blocks).toEqual([])
  })
  it("drops blocks for subjects the user did not select", () => {
    const { blocks } = sanitizePlan({ blocks: [block({ subjectId: "hallucinated" })] }, ctx())
    expect(blocks).toEqual([])
  })
  it("keeps blocks with no subject", () => {
    const { blocks } = sanitizePlan({ blocks: [block({ subjectId: null })] }, ctx())
    expect(blocks).toHaveLength(1)
    expect(blocks[0].subjectId).toBeNull()
  })
  it("drops blocks that overlap classes or each other", () => {
    const busy = new Map([["2026-10-01", [{ start: 18 * 60 + 30, end: 20 * 60 }]]])
    const { blocks } = sanitizePlan(
      {
        blocks: [
          block(), // 18:00-19:30 overlaps the 18:30-20:00 class
          block({ startTime: "20:00", endTime: "21:00" }),
          block({ startTime: "20:30", endTime: "21:30" }), // overlaps the previous block
        ],
      },
      ctx({ busyByDate: busy })
    )
    expect(blocks.map((b) => b.startTime)).toEqual(["20:00"])
  })
  it("enforces the daily study cap", () => {
    const { blocks } = sanitizePlan(
      {
        blocks: [
          block({ startTime: "08:00", endTime: "10:00" }),
          block({ startTime: "11:00", endTime: "13:00" }), // would reach 240 > 180
          block({ startTime: "14:00", endTime: "15:00" }), // 120 + 60 = 180, allowed
        ],
      },
      ctx()
    )
    expect(blocks.map((b) => b.startTime)).toEqual(["08:00", "14:00"])
  })
})

describe("buildPlanPrompt", () => {
  const p = buildPlanPrompt({
    startDate: "2026-09-30",
    endDate: "2026-10-10",
    hoursPerDay: 3,
    subjects: [
      {
        id: "s1",
        name: "Data Structures",
        examDate: "2026-10-10",
        mastery: 0.4,
        attendance: "Below requirement",
      },
    ],
    tasks: [{ title: "Lab record", subject: "DBMS", dueAt: "2026-10-02" }],
    busy: ["2026-10-01 10:00-11:00"],
  })
  it("gives the model the ids, dates, limits and a JSON-only contract", () => {
    expect(p.user).toContain("s1")
    expect(p.user).toContain("Data Structures")
    expect(p.user).toContain("2026-10-10")
    expect(p.user).toContain("3 hours")
    expect(p.user).toContain("2026-10-01 10:00-11:00")
    expect(p.user).toContain("Lab record")
    expect(p.system).toMatch(/only valid JSON/i)
    expect(p.user).toContain('"blocks"')
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "FAIL|Cannot find|passed|failed"`
Expected: FAIL, cannot find `@/lib/ai/study-plan`.

- [ ] **Step 3: Implement**

Create `frontend/src/lib/ai/study-plan.ts`:
```ts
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
): { ok: true; startDate: string; endDate: string } | { ok: false; error: string } {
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
    if ([...busy, ...used].some((i) => overlaps(interval, i))) continue

    const total = (minutesByDate.get(c.date) ?? 0) + length
    if (total > ctx.maxMinutesPerDay) continue

    accepted.push(c)
    usedByDate.set(c.date, [...used, interval])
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
          .map((t) => `- ${t.title}${t.subject ? ` (${t.subject})` : ""}, due ${t.dueAt}`)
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
```

- [ ] **Step 4: Verify GREEN**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend 2>&1 | grep -E "✓|FAIL|passed|failed"`
Expected: `study-plan` tests pass (about 17). If the "daily cap" test fails, re-check the arithmetic: 120 + 120 = 240 exceeds 180, so the second block is dropped and the third (60) brings the total to 180, which is allowed.

- [ ] **Step 5: Write the route**

Create `frontend/src/app/api/ai/study-plan/route.ts`:
```ts
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { isPro } from "@/lib/auth/plan-gate"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { aiConfigured, generateJson } from "@/lib/ai/client"
import {
  checkAiLimit,
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
} from "@/lib/ai/ai-rate-limit"
import {
  PlanBody,
  buildPlanPrompt,
  sanitizePlan,
  validatePlanRequest,
  addDaysStr,
  type Interval,
} from "@/lib/ai/study-plan"
import { slotAppliesOn } from "@/lib/schedule/today-slots"
import { dayOfWeekFor } from "@/lib/time/day-of-week"
import { localDate } from "@/lib/notifications/digest"
import { parseHm } from "@/lib/notifications/reminders"
import { loadSubjectSummaries } from "@/lib/attendance/subject-summaries"

// POST /api/ai/study-plan — Student Pro. Builds a revision plan around the
// student's classes and exam dates and stores it as ScheduleBlock rows with
// source AI_PLAN. Regenerating replaces only AI_PLAN blocks in the plan's date
// range; the student's own (MANUAL) blocks and the free optimizer's
// (GENERATED) blocks are never touched.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Pro gate first, so a Free user never spends an AI usage row or a model call.
  if (!isPro(user.plan)) {
    return NextResponse.json(
      { error: "pro_required", message: "Study plans are part of Student Pro." },
      { status: 403 }
    )
  }
  if (!aiConfigured()) {
    return NextResponse.json(
      { error: "AI isn't set up yet (missing key)." },
      { status: 503 }
    )
  }

  const burst = checkRateLimit(
    `${user.id}:ai:study-plan`,
    RATE_LIMITS.ai.limit,
    RATE_LIMITS.ai.windowMs
  )
  if (!burst.allowed) return rateLimitResponse(burst)

  const daily = await checkAiLimit(user.id, user.plan)
  if (!daily.allowed) {
    return NextResponse.json(
      { error: "You've reached today's AI limit.", upgradeRequired: false },
      { status: 429 }
    )
  }
  const budget = await checkGlobalAiBudget()
  if (!budget.allowed) {
    return NextResponse.json(
      { error: "AI is temporarily unavailable (usage cap reached)." },
      { status: 503 }
    )
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = PlanBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { timezone: true },
  })
  const today = localDate(new Date(), profile?.timezone ?? "Asia/Kolkata")
  const range = validatePlanRequest(body, today)
  if (!range.ok) {
    return NextResponse.json({ error: range.error }, { status: 400 })
  }
  const { startDate, endDate } = range
  const startAt = new Date(`${startDate}T00:00:00.000Z`)
  const endAt = new Date(`${endDate}T00:00:00.000Z`)

  // Every selected subject must belong to this user.
  const subjects = await prisma.subject.findMany({
    where: { userId: user.id, id: { in: body.subjectIds } },
    select: { id: true, name: true, masteryScore: true },
  })
  if (subjects.length !== new Set(body.subjectIds).size) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const [slots, existingBlocks, openTasks, summaries] = await Promise.all([
    prisma.classSlot.findMany({
      where: { userId: user.id },
      select: {
        day: true,
        startTime: true,
        endTime: true,
        effectiveFrom: true,
        effectiveTo: true,
      },
    }),
    prisma.scheduleBlock.findMany({
      where: {
        userId: user.id,
        date: { gte: startAt, lte: endAt },
        // AI_PLAN blocks are about to be replaced, so they do not count as busy.
        source: { not: "AI_PLAN" },
      },
      select: { date: true, startTime: true, endTime: true },
    }),
    prisma.task.findMany({
      where: {
        userId: user.id,
        completed: false,
        dueAt: { not: null, lte: new Date(`${addDaysStr(endDate, 1)}T00:00:00.000Z`) },
      },
      orderBy: { dueAt: "asc" },
      take: 20,
      select: { title: true, dueAt: true, subject: { select: { name: true } } },
    }),
    loadSubjectSummaries(user.id, body.subjectIds),
  ])

  // Busy intervals per date: the weekly timetable expanded over the range, plus
  // the student's own blocks.
  const busyByDate = new Map<string, Interval[]>()
  const busyLines: string[] = []
  const addBusy = (date: string, start: string, end: string) => {
    const list = busyByDate.get(date) ?? []
    list.push({ start: parseHm(start), end: parseHm(end) })
    busyByDate.set(date, list)
    busyLines.push(`${date} ${start}-${end}`)
  }
  for (let d = startDate; d <= endDate; d = addDaysStr(d, 1)) {
    const day = dayOfWeekFor(d)
    for (const s of slots) {
      if (s.day === day && slotAppliesOn(s, d)) addBusy(d, s.startTime, s.endTime)
    }
  }
  for (const b of existingBlocks) {
    addBusy(b.date.toISOString().slice(0, 10), b.startTime, b.endTime)
  }

  const examBySubject = new Map(body.examDates.map((e) => [e.subjectId, e.date]))
  const attendanceBySubject = new Map(summaries.map((s) => [s.subjectId, s.sentence]))
  const prompt = buildPlanPrompt({
    startDate,
    endDate,
    hoursPerDay: body.hoursPerDay,
    subjects: subjects.map((s) => ({
      id: s.id,
      name: s.name,
      examDate: examBySubject.get(s.id) ?? "no exam date",
      mastery: s.masteryScore,
      attendance: attendanceBySubject.get(s.id) ?? "unknown",
    })),
    tasks: openTasks.map((t) => ({
      title: t.title,
      subject: t.subject?.name ?? null,
      dueAt: (t.dueAt as Date).toISOString().slice(0, 10),
    })),
    busy: busyLines.slice(0, 300),
  })

  // Reserve the usage row before the (slow) model call so the daily count
  // cannot be raced, then backfill real tokens afterwards.
  const usage = await logAiUsage(user.id, "study-plan", 0)

  let result
  try {
    result = await generateJson<unknown>(prompt.system, prompt.user, 4096)
  } catch {
    return NextResponse.json(
      { error: "AI generation failed. Please try again." },
      { status: 502 }
    )
  }
  await recordAiTokens(usage.id, result.tokens)

  const { blocks, dropped } = sanitizePlan(result.data, {
    startDate,
    endDate,
    subjectIds: new Set(body.subjectIds),
    busyByDate,
    maxMinutesPerDay: body.hoursPerDay * 60,
  })
  if (blocks.length === 0) {
    return NextResponse.json(
      { error: "Couldn't build a plan. Try again." },
      { status: 502 }
    )
  }

  await prisma.$transaction([
    prisma.scheduleBlock.deleteMany({
      where: {
        userId: user.id,
        source: "AI_PLAN",
        date: { gte: startAt, lte: endAt },
      },
    }),
    prisma.scheduleBlock.createMany({
      data: blocks.map((b) => ({
        userId: user.id,
        date: new Date(`${b.date}T00:00:00.000Z`),
        label: b.label,
        startTime: b.startTime,
        endTime: b.endTime,
        subjectId: b.subjectId,
        source: "AI_PLAN" as const,
      })),
    }),
  ])

  const created = await prisma.scheduleBlock.findMany({
    where: {
      userId: user.id,
      source: "AI_PLAN",
      date: { gte: startAt, lte: endAt },
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    include: { subject: { select: { name: true, color: true } } },
  })
  return NextResponse.json({ blocks: created, dropped })
}
```

- [ ] **Step 6: Verify and commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2 && npm run test -w frontend 2>&1 | grep -E "passed|failed"
git add frontend/src/lib/ai/study-plan.ts frontend/src/lib/ai/study-plan.test.ts frontend/src/app/api/ai/study-plan/route.ts
git commit -m "feat(ai): Pro study plan endpoint with server-side plan sanitizing

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Expected: tsc silent, lint clean, tests pass. If `tsc` flags `generateJson<unknown>` result typing, keep `result.data` as `unknown` (already typed).

---

### Task 11: GitHub Actions scheduling

**Files:**
- Create: `.github/workflows/cron.yml`
- Modify: `frontend/vercel.json` (remove the `crons` block)
- Modify: `frontend/src/app/api/cron/digest/route.ts` (header comment about scheduling)
- Modify: `frontend/.env.example` (`CRON_SECRET` comment)

**Interfaces:**
- Produces: hourly `GET $APP_URL/api/cron/digest` and every-10-minutes `GET $APP_URL/api/cron/reminders`, each with `Authorization: Bearer $CRON_SECRET`. Repository secrets `APP_URL` (e.g. `https://vespor.app`, no trailing slash) and `CRON_SECRET` are required; the workflow fails visibly if either is empty or the endpoint returns non-2xx.

Configuration files: no unit test. The check is YAML parsing and a dry run of the curl logic.

- [ ] **Step 1: Write the workflow**

Create `.github/workflows/cron.yml`:
```yaml
name: Scheduled jobs

# Vercel Hobby cannot run sub-daily crons (it fails the whole deploy), so the
# schedules live here and call the app's secret-gated cron endpoints.
#
# Notes:
# - GitHub may delay scheduled runs by several minutes under load. The digest is
#   hour-granular and reminders use a lead time larger than the delay, so this
#   is harmless.
# - GitHub disables scheduled workflows after 60 days without repository
#   activity. Any push re-enables them.
# - Required repository secrets: APP_URL (https://vespor.app) and CRON_SECRET
#   (must equal the CRON_SECRET set in Vercel).

on:
  schedule:
    - cron: "0 * * * *" # digest, hourly
    - cron: "*/10 * * * *" # reminders, every 10 minutes
  workflow_dispatch:

permissions: {}

jobs:
  digest:
    name: Daily digest (hourly run)
    if: github.event_name == 'workflow_dispatch' || github.event.schedule == '0 * * * *'
    runs-on: ubuntu-latest
    timeout-minutes: 5
    concurrency:
      group: cron-digest
      cancel-in-progress: false
    steps:
      - name: Call digest cron
        env:
          APP_URL: ${{ secrets.APP_URL }}
          CRON_SECRET: ${{ secrets.CRON_SECRET }}
        run: |
          test -n "$APP_URL" && test -n "$CRON_SECRET" || { echo "APP_URL and CRON_SECRET secrets are required"; exit 1; }
          curl --fail-with-body --silent --show-error --max-time 120 \
            -H "Authorization: Bearer $CRON_SECRET" \
            "$APP_URL/api/cron/digest"

  reminders:
    name: Push reminders (every 10 minutes)
    if: github.event_name == 'workflow_dispatch' || github.event.schedule == '*/10 * * * *'
    runs-on: ubuntu-latest
    timeout-minutes: 5
    concurrency:
      group: cron-reminders
      cancel-in-progress: false
    steps:
      - name: Call reminders cron
        env:
          APP_URL: ${{ secrets.APP_URL }}
          CRON_SECRET: ${{ secrets.CRON_SECRET }}
        run: |
          test -n "$APP_URL" && test -n "$CRON_SECRET" || { echo "APP_URL and CRON_SECRET secrets are required"; exit 1; }
          curl --fail-with-body --silent --show-error --max-time 120 \
            -H "Authorization: Bearer $CRON_SECRET" \
            "$APP_URL/api/cron/reminders"
```

- [ ] **Step 2: Remove the Vercel crons block**

Replace the whole contents of `frontend/vercel.json` with:
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json"
}
```

- [ ] **Step 3: Fix the stale scheduling comment in the digest route**

In `frontend/src/app/api/cron/digest/route.ts` replace the comment block from `// ⚠️ It is currently SCHEDULED DAILY` through `// with CRON_SECRET at no cost) and drop the \`crons\` block entirely.` (the paragraph beginning "⚠️ It is currently SCHEDULED DAILY" and the paragraph beginning "To restore the intended behaviour") with:
```
// It runs HOURLY, driven by .github/workflows/cron.yml, which curls this
// endpoint with CRON_SECRET. (Vercel's Hobby plan refuses any cron running
// more than once a day and the refusal fails the entire deploy, so there is no
// `crons` block in frontend/vercel.json.)
```
(Open the file, locate those two paragraphs between the "This handler is BUILT to run hourly (DEC-035)" paragraph and the "Academic until then" paragraph, and replace them; leave the surrounding paragraphs.)

- [ ] **Step 4: Update the env example**

In `frontend/.env.example` replace
```
# Cron — authorizes the task-digest cron route (sent by Vercel as a Bearer token)
CRON_SECRET=
```
with
```
# Cron — authorizes /api/cron/digest and /api/cron/reminders. Sent as a Bearer
# token by .github/workflows/cron.yml; set the same value there as a repository
# secret (with APP_URL, e.g. https://vespor.app).
CRON_SECRET=
```

- [ ] **Step 5: Validate and commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
node -e "JSON.parse(require('fs').readFileSync('frontend/vercel.json','utf8')); console.log('vercel.json ok')"
node -e "const y=require('fs').readFileSync('.github/workflows/cron.yml','utf8'); if(!/schedule:/.test(y)||!/reminders/.test(y)) process.exit(1); console.log('cron.yml has both jobs')"
(cd frontend && npx tsc --noEmit) && npm run lint 2>&1 | tail -2
git add .github/workflows/cron.yml frontend/vercel.json frontend/src/app/api/cron/digest/route.ts frontend/.env.example
git commit -m "ci(cron): drive digest hourly and reminders every 10 min from GitHub Actions

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Expected: both checks print OK; tsc and lint clean. The founder must add the `APP_URL` and `CRON_SECRET` repository secrets before the jobs can succeed; until then they fail loudly instead of silently doing nothing.

---

### Task 12: API contract and drift check

**Files:**
- Create: `docs/api/v1-contract.md`
- Create: `scripts/api-contract-check.mjs`
- Modify: `.github/workflows/ci.yml` (add a step after "Unit tests (frontend)")

**Interfaces:**
- Produces: `node scripts/api-contract-check.mjs [--root <dir>] [--contract <file>]` exits 0 when every `| METHOD | /api/path |` row in the contract maps to a `frontend/src/app/api/<path>/route.ts` (path params written `{id}` map to `[id]` directories) that exports that method; exits 1 listing each problem otherwise. It also prints how many routes exist that the contract does not list (informational).

- [ ] **Step 1: Write the contract document**

Create `docs/api/v1-contract.md`:
````markdown
# Vespor API v1 contract

The endpoints the native iOS and Android apps may rely on. Source of truth for
request and response shapes is each route's Zod schema under
`frontend/src/app/api/<path>/route.ts`; this document lists which endpoints are
part of the contract, and the conventions and error codes that apply to all of
them. `scripts/api-contract-check.mjs` (run in CI) fails when a listed endpoint
or method no longer exists. It does not check request or response bodies.

## Conventions

- **Base URL:** `https://vespor.app`. All paths below are relative to it.
- **Auth:** `Authorization: Bearer <Clerk session JWT>`. No cookies. A 401 means
  refresh the token once and retry.
- **Bodies:** JSON, strict (unknown fields are rejected with 400).
- **Idempotency:** `POST /api/tasks`, `POST /api/notes`, `POST /api/attendance`
  accept `Idempotency-Key: <8-128 chars of A-Za-z0-9_->`. A retry with the same
  key returns the first result with header `Idempotent-Replay: true`. Keys expire
  after 24 hours. Only 2xx results are stored.
- **Dates:** `YYYY-MM-DD` for calendar dates; ISO 8601 UTC for instants.
- **Deep links** used in push payloads: `vespor://today`, `vespor://task/{id}`,
  `vespor://subject/{id}`.

## Error codes

| Status | Body | Meaning |
|---|---|---|
| 400 | `{"error": "..."}` | Invalid body |
| 401 | `{"error": "Unauthorized"}` | Missing or invalid token |
| 403 | `{"error": "launch_gate"}` | Signed in but not yet allowed while the launch gate is on |
| 403 | `{"error": "pro_required"}` | Student Pro feature |
| 409 | `{"error": "request_in_progress"}` | Same idempotency key still running; retry after `Retry-After` |
| 422 | `{"error": "idempotency_key_reused"}` | Key already used for a different operation |
| 429 | `{"error": "..."}` | Rate limited; honor `Retry-After` |
| 503 | `{"error": "Service not configured"}` | Optional service not set up |

## New in Phase 2

### POST /api/push-tokens
Body `{ "token": string (20-4096), "platform": "ios" | "android" }`. Registers or
refreshes this device; a token seen under another user is rebound to the caller.
At most 10 tokens per user (oldest pruned). Response `200 {"ok": true}`.

### DELETE /api/push-tokens
Body `{ "token": string }`. Call on sign-out. Removes only the caller's token.
Response `200 {"ok": true}`.

### GET /api/widget/today
Returns `{ date, nextClass, classes[], margins[], tasks[] }`:
- `classes[]`: `{ id, startTime, endTime, subject, room }` (cancelled excluded)
- `margins[]`: up to 3 of `{ subject, sentence, state }`, state one of
  `safe | caution | critical | none`
- `tasks[]`: up to 5 of `{ id, title, dueAt, overdue }`, overdue or due within 24 h

Sends `ETag`; send `If-None-Match` to receive `304` when unchanged.

### POST /api/ai/study-plan
Student Pro. Body `{ subjectIds: string[], examDates: { subjectId, date }[],
hoursPerDay: 1-12, startDate?: "YYYY-MM-DD" }`. Exams must fall between the start
date and 28 days after it. Response `{ blocks: ScheduleBlock[], dropped: number }`.
Errors: `403 pro_required`, `400 start_in_past | exam_subject_not_selected |
exam_out_of_range`, `404 Subject not found`, `429` daily AI cap, `502` generation
failed.

### DELETE /api/user/me
Body `{ "confirm": "DELETE" }`. Deletes the account and all data. Response
`200 {"ok": true, "activeSubscription": boolean}`. Errors: `400 confirm_required`,
`500 storage_cleanup_failed` (nothing deleted, safe to retry),
`500 identity_delete_failed` (data deleted; sign in again and retry to finish).

## Endpoints

Rows in this table are machine-checked. Notes are informational.

| Method | Path | Notes |
|---|---|---|
| GET | /api/user/me | Profile, plan, subscription |
| PATCH | /api/user/me | Update stream |
| DELETE | /api/user/me | Account deletion (above) |
| POST | /api/onboarding/complete | Provisions the account in one transaction |
| GET | /api/universities | Public list |
| GET | /api/subjects | |
| POST | /api/subjects | |
| GET | /api/subjects/{id} | |
| PUT | /api/subjects/{id} | |
| DELETE | /api/subjects/{id} | |
| GET | /api/semesters | |
| POST | /api/semesters | |
| GET | /api/modules | |
| POST | /api/modules | |
| PATCH | /api/modules/{id} | |
| DELETE | /api/modules/{id} | |
| POST | /api/lessons | |
| PATCH | /api/lessons/{id} | |
| DELETE | /api/lessons/{id} | |
| GET | /api/class-slots | Timetable |
| POST | /api/class-slots | |
| PATCH | /api/class-slots/{id} | |
| DELETE | /api/class-slots/{id} | |
| GET | /api/attendance | |
| POST | /api/attendance | Idempotency-Key supported |
| PATCH | /api/attendance/{id} | |
| DELETE | /api/attendance/{id} | |
| GET | /api/attendance/day | |
| GET | /api/attendance/summary | |
| GET | /api/attendance/unmarked | Catch-up list |
| POST | /api/attendance/settings | |
| GET | /api/marks | |
| POST | /api/marks/import | |
| POST | /api/marks/import/commit | |
| GET | /api/grade-scales | |
| PUT | /api/subject-results/{subjectId} | |
| GET | /api/assessments | |
| POST | /api/assessments | |
| PATCH | /api/assessments/{id} | |
| DELETE | /api/assessments/{id} | |
| GET | /api/tasks | |
| POST | /api/tasks | Idempotency-Key supported |
| PUT | /api/tasks/{id} | |
| DELETE | /api/tasks/{id} | |
| GET | /api/schedule | Blocks for a day, all sources |
| POST | /api/schedule | Manual block |
| PATCH | /api/schedule/{id} | |
| DELETE | /api/schedule/{id} | |
| POST | /api/schedule/generate | Free heuristic optimizer |
| POST | /api/ai/study-plan | Student Pro (above) |
| GET | /api/study-sessions | Focus timer |
| POST | /api/study-sessions | |
| GET | /api/habits | |
| POST | /api/habits | |
| PUT | /api/habits/{id} | |
| DELETE | /api/habits/{id} | |
| POST | /api/habits/{id}/log/{date} | |
| DELETE | /api/habits/{id}/log/{date} | |
| GET | /api/notes | |
| POST | /api/notes | Idempotency-Key supported |
| GET | /api/notes/{id} | |
| PUT | /api/notes/{id} | |
| DELETE | /api/notes/{id} | |
| GET | /api/files | |
| POST | /api/files | Multipart upload |
| DELETE | /api/files/{id} | |
| GET | /api/files/{id}/download | |
| GET | /api/flashcards | |
| GET | /api/flashcards/{id} | |
| DELETE | /api/flashcards/{id} | |
| POST | /api/flashcards/{id}/review | |
| GET | /api/flashcards/review | Due cards |
| GET | /api/quiz/{id} | |
| POST | /api/quiz/{id}/submit | |
| GET | /api/pyq/papers | |
| POST | /api/pyq/papers | |
| GET | /api/pyq/papers/{id} | |
| DELETE | /api/pyq/papers/{id} | |
| POST | /api/pyq/generate | |
| GET | /api/digest | |
| GET | /api/search | |
| GET | /api/notification-prefs | |
| PUT | /api/notification-prefs | |
| POST | /api/ai/explain | |
| POST | /api/ai/flashcards/generate | |
| POST | /api/ai/quiz/generate | |
| GET | /api/ai/ocr | |
| POST | /api/ai/ocr | |
| POST | /api/ai/transcribe | |
| GET | /api/ai/usage | |
| GET | /api/community | |
| POST | /api/community | Pro upload |
| GET | /api/community/{id}/download | |
| GET | /api/library-items | |
| POST | /api/library-items | |
| PATCH | /api/library-items/{id} | |
| DELETE | /api/library-items/{id} | |
| POST | /api/push-tokens | New (above) |
| DELETE | /api/push-tokens | New (above) |
| GET | /api/widget/today | New (above) |
````

- [ ] **Step 2: Write the check script**

Create `scripts/api-contract-check.mjs`:
```js
#!/usr/bin/env node
// Fails when docs/api/v1-contract.md lists an endpoint or method that no longer
// exists under frontend/src/app/api. Detects missing routes and methods, not
// request or response body drift (those live in each route's Zod schema).
//
// Usage: node scripts/api-contract-check.mjs [--root <dir>] [--contract <file>]

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(opt("--root", path.join(here, "..")))
const contract = path.resolve(
  opt("--contract", path.join(root, "docs/api/v1-contract.md"))
)
const apiDir = path.join(root, "frontend/src/app/api")

const ROW = /^\|\s*(GET|POST|PUT|PATCH|DELETE)\s*\|\s*(\/api\/[^\s|]+)\s*\|/

if (!existsSync(contract)) {
  console.error(`Contract not found: ${contract}`)
  process.exit(1)
}

const endpoints = []
for (const line of readFileSync(contract, "utf8").split("\n")) {
  const m = ROW.exec(line)
  if (m) endpoints.push({ method: m[1], route: m[2] })
}
if (endpoints.length === 0) {
  console.error("No endpoints parsed from the contract; is the table intact?")
  process.exit(1)
}

const problems = []
const seen = new Set()
for (const { method, route } of endpoints) {
  const id = `${method} ${route}`
  if (seen.has(id)) {
    problems.push(`Duplicate row: ${id}`)
    continue
  }
  seen.add(id)

  const dir = route.replace(/^\/api\//, "").replace(/\{([^}]+)\}/g, "[$1]")
  const file = path.join(apiDir, dir, "route.ts")
  if (!existsSync(file)) {
    problems.push(`${id}: no route file at ${path.relative(root, file)}`)
    continue
  }
  const src = readFileSync(file, "utf8")
  const exported = new RegExp(
    `export\\s+(?:async\\s+)?function\\s+${method}\\b|export\\s+const\\s+${method}\\b`
  )
  if (!exported.test(src)) {
    problems.push(`${id}: ${path.relative(root, file)} does not export ${method}`)
  }
}

// Informational: routes that exist but are not in the contract.
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    return statSync(full).isDirectory()
      ? walk(full)
      : name === "route.ts"
        ? [full]
        : []
  })
}
const listedDirs = new Set(
  endpoints.map((e) =>
    path.join(apiDir, e.route.replace(/^\/api\//, "").replace(/\{([^}]+)\}/g, "[$1]"))
  )
)
const unlisted = existsSync(apiDir)
  ? walk(apiDir).filter((f) => !listedDirs.has(path.dirname(f))).length
  : 0

if (problems.length > 0) {
  console.error(`API contract check FAILED (${problems.length} problem(s)):`)
  for (const p of problems) console.error(`  - ${p}`)
  process.exit(1)
}
console.log(
  `API contract OK: ${endpoints.length} endpoints verified. ${unlisted} route file(s) are not in the v1 contract (deferred or web-only).`
)
```

- [ ] **Step 3: Prove the check catches a missing route (RED)**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
S=/private/tmp/claude-501/-Users-nishhaamm-Desktop-projects-vespor--claude-worktrees-major-project-changes-f19fde/1e58b7db-f058-4548-b6f9-387aad2d09b8/scratchpad
mkdir -p "$S"
cp docs/api/v1-contract.md "$S/bad-contract.md"
printf '%s\n' '| GET | /api/does-not-exist | fake |' '| DELETE | /api/tasks | wrong method |' >> "$S/bad-contract.md"
node scripts/api-contract-check.mjs --contract "$S/bad-contract.md"; echo "exit: $?"
```
Expected: prints `API contract check FAILED (2 problem(s))` naming `GET /api/does-not-exist` (no route file) and `DELETE /api/tasks` (does not export DELETE), and `exit: 1`.

- [ ] **Step 4: Run it on the real contract (GREEN)**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && node scripts/api-contract-check.mjs; echo "exit: $?"`
Expected: `API contract OK: 98 endpoints verified. N route file(s) are not in the v1 contract...` and `exit: 0`. If it fails, each line names the endpoint; fix the contract row (or the route) rather than weakening the script. Likely candidates if a row fails: a path whose directory name differs from the row (check `ls frontend/src/app/api/<dir>`).

- [ ] **Step 5: Add to CI and commit**

In `.github/workflows/ci.yml`, insert after the "Unit tests (frontend)" step:
```yaml
      - name: API contract check
        run: node scripts/api-contract-check.mjs
```
Then:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
git add docs/api/v1-contract.md scripts/api-contract-check.mjs .github/workflows/ci.yml
git commit -m "docs(api): v1 contract and CI drift check for listed endpoints

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Full verification and walkthrough

**Files:** none modified (fixes only if a gate fails).

- [ ] **Step 1: Run every CI gate locally**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
npm run lint 2>&1 | tail -2
(cd frontend && npx tsc --noEmit) && echo FRONTEND-TSC-OK
(cd backend && npx tsc --noEmit) && echo BACKEND-TSC-OK
npm run test -w frontend 2>&1 | grep -E "Test Files|Tests "
node scripts/api-contract-check.mjs
DATABASE_URL=postgresql://user:pass@localhost:5432/vespor DIRECT_URL=postgresql://user:pass@localhost:5432/vespor SHADOW_DATABASE_URL=postgresql://user:pass@localhost:5432/vespor_shadow npx prisma validate --schema database/prisma/schema.prisma 2>&1 | tail -1
diff database/prisma/schema.prisma frontend/prisma/schema.prisma && echo SCHEMA-IN-SYNC
npm run build 2>&1 | grep -E "Compiled|error|Error|api/(cron/reminders|push-tokens|widget|ai/study-plan)" | head
```
Expected: lint clean, both `tsc` OK, all Vitest files pass, contract OK, "schema ... is valid", `SCHEMA-IN-SYNC`, build compiles and lists the new routes (`/api/cron/reminders`, `/api/push-tokens`, `/api/widget/today`, `/api/ai/study-plan`).

- [ ] **Step 2: Local walkthrough of the reminders cron against a scratch database**

**Safety first: this starts a dev server. The server must use the local scratch database, never `.env.local`'s production URL.**
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
U="postgresql://$(whoami)@localhost:5433"
psql "$U/postgres" -c "create database vespor_scratch_2b;" && psql "$U/vespor_scratch_2b" -c "create extension if not exists vector;"
DATABASE_URL="$U/vespor_scratch_2b" DIRECT_URL="$U/vespor_scratch_2b" SHADOW_DATABASE_URL="$U/vespor_shadow" \
  npx prisma migrate deploy --schema database/prisma/schema.prisma 2>&1 | tail -2
```
Expected: "All migrations have been successfully applied."

Seed one user whose class starts in 30 minutes (IST). Create `$S/seed.cjs` (scratchpad, do not commit), where `S` is the scratchpad dir used in Task 12:
```js
const { PrismaClient } = require("/Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde/node_modules/@prisma/client")
const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } })

function istPlus(minutes) {
  const t = new Date(Date.now() + minutes * 60_000)
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    weekday: "short",
  }).formatToParts(t)
  const get = (type) => parts.find((p) => p.type === type).value
  const day = { Sun: "SUN", Mon: "MON", Tue: "TUE", Wed: "WED", Thu: "THU", Fri: "FRI", Sat: "SAT" }[get("weekday")]
  return { day, hm: `${get("hour")}:${get("minute")}` }
}

async function main() {
  const user = await prisma.user.create({
    data: { clerkId: "seed_2b", email: "seed2b@example.com", name: "Seed" },
  })
  await prisma.studentProfile.create({ data: { userId: user.id, timezone: "Asia/Kolkata" } })
  await prisma.notificationPref.create({ data: { userId: user.id } })
  await prisma.pushToken.create({
    data: { userId: user.id, token: "t".repeat(64), platform: "ios" },
  })
  const subject = await prisma.subject.create({
    data: { userId: user.id, name: "Data Structures" },
  })
  const start = istPlus(30)
  const end = istPlus(90)
  await prisma.classSlot.create({
    data: { userId: user.id, subjectId: subject.id, day: start.day, startTime: start.hm, endTime: end.hm, room: "B204" },
  })
  console.log("seeded", user.id, start)
}
main().finally(() => prisma.$disconnect())
```
Run: `DATABASE_URL="$U/vespor_scratch_2b" node "$S/seed.cjs"`
Expected: `seeded <id> { day: '...', hm: 'HH:MM' }`. If Prisma reports a missing required field on `studentProfile` or `user`, add that field with a plausible value and rerun; do not change the schema.

Start the server with explicit local URLs and call the dry run:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
DATABASE_URL="$U/vespor_scratch_2b" DIRECT_URL="$U/vespor_scratch_2b" NEXT_PUBLIC_SUPABASE_URL=http://localhost CRON_SECRET=walkthrough npm run dev > "$S/dev.log" 2>&1 &
```
Wait until `grep -q "Ready" "$S/dev.log"` succeeds, then:
```bash
grep -m1 -E "DATABASE_URL|supabase" "$S/dev.log" || true   # nothing should mention production hosts
curl -s -H "Authorization: Bearer walkthrough" "http://localhost:3000/api/cron/reminders?dry=1"
curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/cron/reminders?dry=1"
```
Expected: first curl returns JSON with `"dry":true,"considered":1,"planned":1` (one class reminder; Wednesday-to-Sunday timing follows the seeded slot) and `"sent":0`; the second returns `401` (no bearer). Then stop the dev server (`kill %1`) and drop the scratch DB: `psql "$U/postgres" -c "drop database vespor_scratch_2b;"`.

If `planned` is 0: check the slot start was in the future within 60 minutes at seed time and that the run happened within 30 minutes of seeding; rerun the seed with a fresh database rather than editing code.

- [ ] **Step 3: Unauthenticated behavior of the new routes (no Clerk token needed)**

With the dev server still running from Step 2 (before killing it):
```bash
for p in /api/push-tokens /api/widget/today /api/user/me; do printf "%s " "$p"; curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000$p"; done
```
Expected: without Clerk keys the middleware is a pass-through and the handlers answer `503` (service not configured) or `401`; none returns 200 or 500. Record the actual codes. Live authenticated checks of the launch gate, push registration, deletion, idempotency replay, widget ETag and study plan need a Clerk bearer token from the dev Clerk instance and are NOT run in this plan; state that in the final report.

- [ ] **Step 4: Security checklist**

Confirm and note in the final report:
- Every new query is scoped to `userId`: `grep -n "userId" frontend/src/app/api/push-tokens/route.ts frontend/src/app/api/widget/today/route.ts frontend/src/app/api/ai/study-plan/route.ts` shows filters on every `prisma.*` call; `cron/reminders` scans by design but only acts on each row's own `userId`.
- Cron routes are closed without `CRON_SECRET` in production (covered by `cron-auth` tests).
- `DELETE /api/user/me` requires the typed confirmation and only ever deletes the caller (`user.id` from the session).
- No secrets in `NEXT_PUBLIC_`: `grep -rn "NEXT_PUBLIC_.*\(CRON\|FCM\|BETA\)" frontend/src frontend/.env.example` prints nothing.
- Study-plan output is never trusted: `sanitizePlan` is the only path from model output to the database.
- No `.env*` files changed except `.env.example`: `git diff --stat origin/main..HEAD -- 'frontend/.env*' 'database/.env*'` lists only `.env.example`.

- [ ] **Step 5: Report**

Report every command's result to the founder, including anything not run (Step 3's authenticated checks) and the two founder-owned actions still required before anything runs in production: add the `APP_URL` and `CRON_SECRET` GitHub secrets, and supply `FCM_PROJECT_ID` plus `FCM_SERVICE_ACCOUNT_JSON`. Do not run `db:deploy`; production migration needs the founder's explicit approval.

---

## Self-review

**Spec coverage (§3.3 to §3.10):** §3.3 scheduling and reminders (Tasks 4, 5, 11; digest cadence restored by Task 11; purge of expired idempotency keys and old deliveries in Task 5). §3.4 account deletion (Task 7, with the documented order change). §3.5 offline writes (Task 6: tasks, notes, attendance; 24 h expiry purged in Task 5). §3.6 widget (Task 9). §3.7 study plan (Task 10: Pro gate, ai tier, `checkAiLimit`, `logAiUsage`, sanitizer, `AI_PLAN`, replace-only-AI_PLAN). §3.8 `sync` tier (Task 8). §3.9 route audit is carried by the contract's endpoint table and the "deferred, untouched" routes staying out of it (Task 12). §3.10 contract and drift check (Task 12). Verification section covered by Task 13. Known limitation of §3.10 stated in the contract itself: body shapes are not machine-checked.

**Placeholder scan:** no TBD or "handle edge cases" steps; all code shown; Task 6 Steps 6 to 8 and Task 11 Step 3 give exact old and new text. The seed script and walkthrough carry explicit fallbacks.

**Type consistency:** `TodaySlot`, `SubjectSummary`, `PlannedPush`, `PlanInput`, `WidgetPayload`, `CleanBlock`, `Interval` are defined once and imported by name; `claimDelivery` and `releaseDelivery` signatures match Plan 2A; `planReminders` input fields match what the cron route builds; `runIdempotent` outcome shapes match `withIdempotency`; `withIdempotency(req, userId, route, handler)` is called with the same argument order in all three routes.
