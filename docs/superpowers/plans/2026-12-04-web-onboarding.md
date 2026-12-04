# Web Onboarding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the web onboarding UI at `/onboarding` on top of the existing `POST /api/onboarding/complete`.

**Architecture:** A pure `draft.ts` module holds the draft, step list, validation and payload, and is unit tested. React components render one screen each; `onboarding-flow.tsx` holds state and sends one request on Finish. No API or schema change.

**Tech Stack:** Next.js 14 App Router, React, TypeScript, Vitest (node environment), plain CSS.

Spec: `docs/superpowers/specs/2026-12-04-web-onboarding-design.md`

## Global Constraints

- Prettier: no semicolons, double quotes, 2 spaces, `trailingComma: es5`.
- No schema change, no API change, no new dependency.
- Payload keys must match the route's `.strict()` body; omit empty optional fields.
- Limits: subjects 1-30, classes 0-80, year 1-10, semester number 1-20, credits 0-30 integer, college 200, branch 200, batch 50, subject name 200, code 50, room 100 characters.
- Mint, light only, usable from 320px. Accent is `rgb(var(--m-mint))` under the `.mint` class.
- `/onboarding` opens in development only. Middleware is unchanged.
- Never run the app against `frontend/.env.local` (production). Use `npm run dev:local`.

## Setup

- [ ] Branch from `origin/main` in a worktree (skill `superpowers:using-git-worktrees`), branch `feat/web-onboarding`. The current checkout has unrelated uncommitted files; leave them.
- [ ] Copy the spec and this plan into the worktree, then `npm install` at its root (needs about 2 GB free).
- [ ] `git add docs/superpowers && git commit -m "docs: web onboarding spec and plan"`

All commands below run at the worktree root.

---

### Task 1: Draft module

**Files:**
- Create: `frontend/src/features/onboarding/draft.ts`
- Test: `frontend/src/features/onboarding/draft.test.ts`

**Interfaces:**
- Produces: types `Draft`, `SubjectDraft`, `SlotDraft`, `StepId`, `Errors`; `emptyDraft()`, `stepsFor(draft): StepId[]`, `validateStep(draft, step): Errors`, `removeSubject(draft, id): Draft`, `toPayload(draft)`, `readDraft(raw): Draft | null`, constants `DRAFT_KEY`, `DAYS`, `STREAMS`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import {
  emptyDraft,
  readDraft,
  removeSubject,
  stepsFor,
  toPayload,
  validateStep,
  type Draft,
} from "./draft"

const filled = (): Draft => ({
  ...emptyDraft(),
  college: "  IIT Bombay ",
  stream: "ENGINEERING",
  year: "2",
  attendance: 75,
  term: { number: "3", startDate: "2026-12-01", endDate: "2027-04-30" },
  subjects: [
    { id: "a", name: "Data Structures", code: "CS301", credits: "4" },
    { id: "b", name: " Maths ", code: "", credits: "" },
  ],
  slots: [
    {
      id: "x",
      subjectId: "b",
      day: "MON",
      startTime: "09:00",
      endTime: "10:00",
      room: "",
    },
  ],
})

describe("stepsFor", () => {
  it("shows the timetable only on full setup with a term", () => {
    expect(stepsFor(filled())).toEqual([
      "about",
      "term",
      "subjects",
      "timetable",
      "review",
    ])
    expect(stepsFor({ ...filled(), skipTerm: true })).toEqual([
      "about",
      "term",
      "subjects",
      "review",
    ])
    expect(stepsFor({ ...filled(), path: "quick" })).toEqual([
      "about",
      "subjects",
      "review",
    ])
  })
})

describe("validateStep", () => {
  it("accepts a filled draft", () => {
    for (const step of stepsFor(filled()))
      expect(validateStep(filled(), step)).toEqual({})
  })
  it("rejects bad year, term dates, subjects and class times", () => {
    expect(validateStep({ ...filled(), year: "11" }, "about")).toHaveProperty(
      "year"
    )
    const term = { number: "21", startDate: "2027-01-02", endDate: "2027-01-02" }
    const errors = validateStep({ ...filled(), term }, "term")
    expect(errors).toHaveProperty("number")
    expect(errors).toHaveProperty("endDate")
    expect(
      validateStep({ ...filled(), subjects: [] }, "subjects")
    ).toHaveProperty("subjects")
    const d = filled()
    d.slots[0].endTime = "09:00"
    expect(validateStep(d, "timetable")).toHaveProperty("x")
  })
})

describe("toPayload", () => {
  it("trims, omits empty fields and indexes classes", () => {
    expect(toPayload(filled())).toEqual({
      universityName: "IIT Bombay",
      stream: "ENGINEERING",
      year: 2,
      minAttendancePct: 75,
      term: {
        name: "Semester 3",
        number: 3,
        labelType: "semester",
        startDate: "2026-12-01",
        endDate: "2027-04-30",
      },
      subjects: [
        { name: "Data Structures", code: "CS301", creditHours: 4 },
        { name: "Maths" },
      ],
      slots: [
        { subjectIndex: 1, day: "MON", startTime: "09:00", endTime: "10:00" },
      ],
    })
  })
  it("sends null for no attendance rule", () => {
    expect(toPayload({ ...filled(), attendance: null }).minAttendancePct).toBe(
      null
    )
  })
  it("leaves out term, rule and classes when skipped or quick", () => {
    for (const d of [
      { ...filled(), skipTerm: true },
      { ...filled(), path: "quick" as const },
    ]) {
      const payload = toPayload(d)
      expect(payload).not.toHaveProperty("term")
      expect(payload).not.toHaveProperty("minAttendancePct")
      expect(payload).not.toHaveProperty("slots")
    }
    expect(toPayload({ ...filled(), skipTimetable: true })).not.toHaveProperty(
      "slots"
    )
  })
})

describe("removeSubject", () => {
  it("removes the subject and its classes", () => {
    const next = removeSubject(filled(), "b")
    expect(next.subjects.map((s) => s.id)).toEqual(["a"])
    expect(next.slots).toEqual([])
  })
})

describe("readDraft", () => {
  it("round-trips and rejects unreadable values", () => {
    expect(readDraft(JSON.stringify(filled()))).toEqual(filled())
    expect(readDraft(null)).toBeNull()
    expect(readDraft("broken")).toBeNull()
    expect(readDraft(JSON.stringify({ version: 2 }))).toBeNull()
    expect(
      readDraft(JSON.stringify({ ...filled(), subjects: null }))
    ).toBeNull()
  })
})
```

- [ ] **Step 2: Run it, expect failure**

Run: `npm run test -w frontend -- onboarding/draft`
Expected: FAIL, cannot resolve `./draft`.

- [ ] **Step 3: Implement `draft.ts`**

```ts
export const DRAFT_KEY = "vespor.onboarding.draft"
export const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const
export const STREAMS = [
  ["ENGINEERING", "Engineering"],
  ["MEDICAL", "Medical"],
  ["OTHER", "Other"],
] as const

export type Day = (typeof DAYS)[number]
export type StepId = "about" | "term" | "subjects" | "timetable" | "review"
export type SubjectDraft = {
  id: string
  name: string
  code: string
  credits: string
}
export type SlotDraft = {
  id: string
  subjectId: string
  day: Day
  startTime: string
  endTime: string
  room: string
}
export type Draft = {
  version: 1
  path: "full" | "quick"
  college: string
  stream: "" | (typeof STREAMS)[number][0]
  year: string
  branch: string
  batch: string
  attendance: number | null
  term: { number: string; startDate: string; endDate: string }
  skipTerm: boolean
  subjects: SubjectDraft[]
  slots: SlotDraft[]
  skipTimetable: boolean
}
export type Errors = Record<string, string>

export function emptyDraft(): Draft {
  return {
    version: 1,
    path: "full",
    college: "",
    stream: "",
    year: "",
    branch: "",
    batch: "",
    attendance: 75,
    term: { number: "", startDate: "", endDate: "" },
    skipTerm: false,
    subjects: [],
    slots: [],
    skipTimetable: false,
  }
}

const hasTerm = (d: Draft) => d.path === "full" && !d.skipTerm

export function stepsFor(d: Draft): StepId[] {
  const steps: StepId[] = ["about"]
  if (d.path === "full") steps.push("term")
  steps.push("subjects")
  if (hasTerm(d)) steps.push("timetable")
  steps.push("review")
  return steps
}

const wholeBetween = (value: string, min: number, max: number) =>
  /^\d+$/.test(value.trim()) && Number(value) >= min && Number(value) <= max

export function validateStep(d: Draft, step: StepId): Errors {
  const errors: Errors = {}
  if (step === "about" && d.year.trim() && !wholeBetween(d.year, 1, 10))
    errors.year = "Enter a year from 1 to 10."
  if (step === "term" && hasTerm(d)) {
    const { number, startDate, endDate } = d.term
    if (!wholeBetween(number, 1, 20))
      errors.number = "Enter a semester from 1 to 20."
    if (!startDate) errors.startDate = "Pick a start date."
    if (!endDate) errors.endDate = "Pick an end date."
    else if (startDate && endDate <= startDate)
      errors.endDate = "The end date must come after the start date."
  }
  if (step === "subjects") {
    if (!d.subjects.length) errors.subjects = "Add at least one subject."
    else if (d.subjects.length > 30) errors.subjects = "30 subjects at most."
    for (const s of d.subjects) {
      if (!s.name.trim()) errors[s.id] = "Enter the subject name."
      else if (s.credits.trim() && !wholeBetween(s.credits, 0, 30))
        errors[s.id] = "Credits must be a whole number from 0 to 30."
    }
  }
  if (step === "timetable" && hasTerm(d) && !d.skipTimetable) {
    if (d.slots.length > 80) errors.slots = "80 classes at most."
    for (const slot of d.slots) {
      if (!d.subjects.some((s) => s.id === slot.subjectId))
        errors[slot.id] = "Pick a subject."
      else if (!slot.startTime || !slot.endTime)
        errors[slot.id] = "Enter start and end times."
      else if (slot.endTime <= slot.startTime)
        errors[slot.id] = "The class must end after it starts."
    }
  }
  return errors
}

export function removeSubject(d: Draft, id: string): Draft {
  return {
    ...d,
    subjects: d.subjects.filter((s) => s.id !== id),
    slots: d.slots.filter((s) => s.subjectId !== id),
  }
}

const optional = <K extends string>(key: K, value: string) =>
  (value.trim() ? { [key]: value.trim() } : {}) as Partial<Record<K, string>>

export function toPayload(d: Draft) {
  const withTerm = hasTerm(d)
  const subjects = d.subjects.map((s) => ({
    name: s.name.trim(),
    ...optional("code", s.code),
    ...(s.credits.trim() ? { creditHours: Number(s.credits) } : {}),
  }))
  const slots = d.slots.map((slot) => ({
    subjectIndex: d.subjects.findIndex((s) => s.id === slot.subjectId),
    day: slot.day,
    startTime: slot.startTime,
    endTime: slot.endTime,
    ...optional("room", slot.room),
  }))
  return {
    ...optional("universityName", d.college),
    ...(d.stream ? { stream: d.stream } : {}),
    ...(d.year.trim() ? { year: Number(d.year) } : {}),
    ...optional("branch", d.branch),
    ...optional("batch", d.batch),
    ...(withTerm
      ? {
          minAttendancePct: d.attendance,
          term: {
            name: `Semester ${Number(d.term.number)}`,
            number: Number(d.term.number),
            labelType: "semester",
            startDate: d.term.startDate,
            endDate: d.term.endDate,
          },
        }
      : {}),
    subjects,
    ...(withTerm && !d.skipTimetable && slots.length ? { slots } : {}),
  }
}

export function readDraft(raw: string | null): Draft | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw)
    if (value?.version !== 1) return null
    const base = emptyDraft()
    const shaped = (Object.keys(base) as (keyof Draft)[]).every((key) => {
      if (key === "attendance")
        return value[key] === null || typeof value[key] === "number"
      if (Array.isArray(base[key])) return Array.isArray(value[key])
      return value[key] !== null && typeof value[key] === typeof base[key]
    })
    return shaped ? (value as Draft) : null
  } catch {
    return null
  }
}
```

- [ ] **Step 4: Run tests, expect pass**

Run: `npm run test -w frontend -- onboarding/draft`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/features/onboarding
git commit -m "feat: onboarding draft, validation and payload"
```

---

### Task 2: Screens, route and styles

**Files:**
- Create: `frontend/src/features/onboarding/components/fields.tsx`
- Create: `frontend/src/features/onboarding/components/about-step.tsx`
- Create: `frontend/src/features/onboarding/components/term-step.tsx`
- Create: `frontend/src/features/onboarding/components/subjects-step.tsx`
- Create: `frontend/src/features/onboarding/components/timetable-step.tsx`
- Create: `frontend/src/features/onboarding/components/review-step.tsx`
- Create: `frontend/src/features/onboarding/components/onboarding-flow.tsx`
- Create: `frontend/src/features/onboarding/onboarding.css`
- Create: `frontend/src/app/onboarding/page.tsx`
- Modify: `frontend/next.config.mjs` (`RETIRED_APP_ROUTES`)

**Interfaces:**
- Consumes: everything Task 1 produces; `api<T>(path, method, body)` from `@/features/workspace/use-workspace`.
- Produces: `<OnboardingFlow />`, route `/onboarding`.
- Every step component takes `StepProps`: `{ draft: Draft; set: (next: Partial<Draft>) => void; errors: Errors }`.

- [ ] **Step 1: `fields.tsx`**

```tsx
import type { InputHTMLAttributes } from "react"
import type { Draft, Errors } from "../draft"

export type StepProps = {
  draft: Draft
  set: (next: Partial<Draft>) => void
  errors: Errors
}

export function Field({
  label,
  error,
  ...input
}: { label: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="ob-field">
      <span>{label}</span>
      <input {...input} aria-invalid={error ? true : undefined} />
      {error && <em role="alert">{error}</em>}
    </label>
  )
}

export function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button type="button" className="ob-chip" aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  )
}
```

- [ ] **Step 2: `about-step.tsx`**

```tsx
import { STREAMS } from "../draft"
import { Chip, Field, type StepProps } from "./fields"

export function AboutStep({ draft, set, errors }: StepProps) {
  return (
    <>
      <h1>About you</h1>
      <Field
        label="College"
        placeholder="Type your college name"
        maxLength={200}
        value={draft.college}
        onChange={(e) => set({ college: e.target.value })}
      />
      <div className="ob-chips" role="group" aria-label="Stream">
        {STREAMS.map(([value, label]) => (
          <Chip
            key={value}
            on={draft.stream === value}
            onClick={() =>
              set({ stream: draft.stream === value ? "" : value })
            }
          >
            {label}
          </Chip>
        ))}
      </div>
      <div className="ob-row">
        <Field
          label="Year"
          inputMode="numeric"
          value={draft.year}
          error={errors.year}
          onChange={(e) => set({ year: e.target.value })}
        />
        <Field
          label="Batch"
          placeholder="2025-29"
          maxLength={50}
          value={draft.batch}
          onChange={(e) => set({ batch: e.target.value })}
        />
      </div>
      <Field
        label="Branch"
        maxLength={200}
        value={draft.branch}
        onChange={(e) => set({ branch: e.target.value })}
      />
    </>
  )
}
```

- [ ] **Step 3: `term-step.tsx`**

```tsx
import { Chip, Field, type StepProps } from "./fields"

const RULES = [75, 80, 85, null]

export function TermStep({ draft, set, errors }: StepProps) {
  const term = (next: Partial<StepProps["draft"]["term"]>) =>
    set({ term: { ...draft.term, ...next } })
  return (
    <>
      <h1>How much can you miss?</h1>
      <div
        className="ob-ring"
        style={{ "--pct": draft.attendance ?? 0 } as React.CSSProperties}
        aria-hidden="true"
      >
        <b>{draft.attendance === null ? "Free" : `${draft.attendance}%`}</b>
      </div>
      <div className="ob-chips" role="group" aria-label="Minimum attendance">
        {RULES.map((rule) => (
          <Chip
            key={String(rule)}
            on={draft.attendance === rule}
            onClick={() => set({ attendance: rule })}
          >
            {rule === null ? "No rule" : `${rule}%`}
          </Chip>
        ))}
      </div>
      <Field
        label="Semester number"
        inputMode="numeric"
        value={draft.term.number}
        error={errors.number}
        onChange={(e) => term({ number: e.target.value })}
      />
      <div className="ob-row">
        <Field
          label="Starts"
          type="date"
          value={draft.term.startDate}
          error={errors.startDate}
          onChange={(e) => term({ startDate: e.target.value })}
        />
        <Field
          label="Ends"
          type="date"
          value={draft.term.endDate}
          error={errors.endDate}
          onChange={(e) => term({ endDate: e.target.value })}
        />
      </div>
    </>
  )
}
```

- [ ] **Step 4: `subjects-step.tsx`**

```tsx
import { removeSubject, type SubjectDraft } from "../draft"
import { Field, type StepProps } from "./fields"

export function SubjectsStep({ draft, set, errors }: StepProps) {
  const edit = (id: string, next: Partial<SubjectDraft>) =>
    set({
      subjects: draft.subjects.map((s) =>
        s.id === id ? { ...s, ...next } : s
      ),
    })
  return (
    <>
      <h1>Your subjects</h1>
      {draft.subjects.map((s, i) => (
        <fieldset className="ob-card" key={s.id}>
          <legend className="ob-sr">Subject {i + 1}</legend>
          <Field
            label="Name"
            maxLength={200}
            value={s.name}
            error={errors[s.id]}
            onChange={(e) => edit(s.id, { name: e.target.value })}
          />
          <div className="ob-row">
            <Field
              label="Code"
              maxLength={50}
              value={s.code}
              onChange={(e) => edit(s.id, { code: e.target.value })}
            />
            <Field
              label="Credits"
              inputMode="numeric"
              value={s.credits}
              onChange={(e) => edit(s.id, { credits: e.target.value })}
            />
          </div>
          <button
            type="button"
            className="ob-link"
            onClick={() => set(removeSubject(draft, s.id))}
          >
            Remove
          </button>
        </fieldset>
      ))}
      {draft.subjects.length < 30 && (
        <button
          type="button"
          className="ob-add"
          onClick={() =>
            set({
              subjects: [
                ...draft.subjects,
                { id: crypto.randomUUID(), name: "", code: "", credits: "" },
              ],
            })
          }
        >
          + Add subject
        </button>
      )}
      {errors.subjects && <em role="alert">{errors.subjects}</em>}
    </>
  )
}
```

- [ ] **Step 5: `timetable-step.tsx`**

```tsx
import { useState } from "react"
import { DAYS, type Day, type SlotDraft } from "../draft"
import { Chip, Field, type StepProps } from "./fields"

export function TimetableStep({ draft, set, errors }: StepProps) {
  const [day, setDay] = useState<Day>("MON")
  const edit = (id: string, next: Partial<SlotDraft>) =>
    set({
      slots: draft.slots.map((s) => (s.id === id ? { ...s, ...next } : s)),
    })
  const invalidDays = new Set(
    draft.slots.filter((s) => errors[s.id]).map((s) => s.day)
  )
  return (
    <>
      <h1>Your timetable</h1>
      <div className="ob-chips" role="group" aria-label="Day">
        {DAYS.map((d) => (
          <Chip key={d} on={day === d} onClick={() => setDay(d)}>
            {d[0] + d.slice(1).toLowerCase()}
            {invalidDays.has(d) ? " !" : ""}
          </Chip>
        ))}
      </div>
      {draft.slots
        .filter((s) => s.day === day)
        .map((slot) => (
          <fieldset className="ob-card" key={slot.id}>
            <legend className="ob-sr">Class</legend>
            <label className="ob-field">
              <span>Subject</span>
              <select
                value={slot.subjectId}
                onChange={(e) => edit(slot.id, { subjectId: e.target.value })}
              >
                {draft.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="ob-row">
              <Field
                label="Starts"
                type="time"
                value={slot.startTime}
                onChange={(e) => edit(slot.id, { startTime: e.target.value })}
              />
              <Field
                label="Ends"
                type="time"
                value={slot.endTime}
                error={errors[slot.id]}
                onChange={(e) => edit(slot.id, { endTime: e.target.value })}
              />
            </div>
            <Field
              label="Room"
              maxLength={100}
              value={slot.room}
              onChange={(e) => edit(slot.id, { room: e.target.value })}
            />
            <button
              type="button"
              className="ob-link"
              onClick={() =>
                set({ slots: draft.slots.filter((s) => s.id !== slot.id) })
              }
            >
              Remove
            </button>
          </fieldset>
        ))}
      {draft.slots.length < 80 && (
        <button
          type="button"
          className="ob-add"
          onClick={() =>
            set({
              slots: [
                ...draft.slots,
                {
                  id: crypto.randomUUID(),
                  subjectId: draft.subjects[0]?.id ?? "",
                  day,
                  startTime: "09:00",
                  endTime: "10:00",
                  room: "",
                },
              ],
            })
          }
        >
          + Add class
        </button>
      )}
      {errors.slots && <em role="alert">{errors.slots}</em>}
    </>
  )
}
```

- [ ] **Step 6: `review-step.tsx`**

```tsx
import { stepsFor, STREAMS, type Draft, type StepId } from "../draft"

function summary(d: Draft, step: StepId) {
  if (step === "about") {
    const stream = STREAMS.find(([v]) => v === d.stream)?.[1]
    return (
      [d.college, stream, d.year && `year ${d.year}`, d.branch, d.batch]
        .filter(Boolean)
        .join(", ") || "Nothing added"
    )
  }
  if (step === "term") {
    if (d.skipTerm) return "Skipped"
    const rule =
      d.attendance === null ? "no attendance rule" : `${d.attendance}% minimum`
    return `Semester ${d.term.number}, ${d.term.startDate} to ${d.term.endDate}, ${rule}`
  }
  if (step === "subjects") return d.subjects.map((s) => s.name).join(", ")
  if (d.skipTimetable || !d.slots.length) return "Add later in Plan"
  return `${d.slots.length} ${d.slots.length === 1 ? "class" : "classes"}`
}

const TITLES = {
  about: "About you",
  term: "Term and attendance",
  subjects: "Subjects",
  timetable: "Timetable",
} as const

export function ReviewStep({
  draft,
  edit,
}: {
  draft: Draft
  edit: (step: StepId) => void
}) {
  return (
    <>
      <h1>Check and finish</h1>
      {stepsFor(draft).map((step) =>
        step === "review" ? null : (
          <section className="ob-card" key={step}>
            <header>
              <h2>{TITLES[step]}</h2>
              <button
                type="button"
                className="ob-link"
                onClick={() => edit(step)}
              >
                Edit<span className="ob-sr"> {TITLES[step]}</span>
              </button>
            </header>
            <p>{summary(draft, step)}</p>
          </section>
        )
      )}
    </>
  )
}
```

- [ ] **Step 7: `onboarding-flow.tsx`**

`step: null` is the Start screen. Skipping the term removes the timetable from the list, so the next step is computed from the updated draft.

```tsx
"use client"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { api } from "@/features/workspace/use-workspace"
import {
  DRAFT_KEY,
  emptyDraft,
  readDraft,
  stepsFor,
  toPayload,
  validateStep,
  type Draft,
  type Errors,
  type StepId,
} from "../draft"
import { AboutStep } from "./about-step"
import { TermStep } from "./term-step"
import { SubjectsStep } from "./subjects-step"
import { TimetableStep } from "./timetable-step"
import { ReviewStep } from "./review-step"
import "../onboarding.css"

function store(draft: Draft | null) {
  try {
    if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    else localStorage.removeItem(DRAFT_KEY)
  } catch {
    // Storage is optional: the draft stays in memory.
  }
}

export function OnboardingFlow() {
  const router = useRouter()
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [step, setStep] = useState<StepId | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState("")
  const sending = useRef(false)

  useEffect(() => {
    let live = true
    try {
      const saved = readDraft(localStorage.getItem(DRAFT_KEY))
      if (saved) setDraft(saved)
    } catch {
      // Storage is unavailable: start empty.
    }
    // A student who is already set up must not run this again: the API would
    // overwrite their profile. If the check fails, setup stays usable.
    api<unknown[]>("subjects")
      .then((subjects) => {
        if (!live) return
        if (Array.isArray(subjects) && subjects.length)
          router.replace("/workspace")
        else setReady(true)
      })
      .catch((error: Error) => {
        if (!live) return
        setFailure(error.message)
        setReady(true)
      })
    return () => {
      live = false
    }
  }, [router])

  const set = (next: Partial<Draft>) => {
    setDraft((old) => {
      const merged = { ...old, ...next }
      store(merged)
      return merged
    })
    setErrors({})
  }

  const goAfter = (next: Draft, from: StepId) => {
    const all = stepsFor(next)
    setErrors({})
    setStep(all[all.indexOf(from) + 1])
  }

  const finish = async () => {
    if (sending.current) return
    for (const id of stepsFor(draft)) {
      const found = validateStep(draft, id)
      if (Object.keys(found).length) {
        setErrors(found)
        setStep(id)
        return
      }
    }
    sending.current = true
    setBusy(true)
    setFailure("")
    try {
      await api("onboarding/complete", "POST", toPayload(draft))
      store(null)
      router.replace("/workspace")
    } catch (error) {
      setFailure((error as Error).message)
      sending.current = false
      setBusy(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (step === null) return setStep("about")
    if (step === "review") return void finish()
    const next = {
      ...draft,
      ...(step === "term" ? { skipTerm: false } : {}),
      ...(step === "timetable" ? { skipTimetable: false } : {}),
    }
    const found = validateStep(next, step)
    if (Object.keys(found).length) return setErrors(found)
    set(next)
    goAfter(next, step)
  }

  const skip = () => {
    if (step !== "term" && step !== "timetable") return
    const next = {
      ...draft,
      ...(step === "term" ? { skipTerm: true } : { skipTimetable: true }),
    }
    set(next)
    goAfter(next, step)
  }

  if (!ready)
    return (
      <main className="mint ob">
        <p role="status">Loading...</p>
      </main>
    )

  const steps = stepsFor(draft)
  const numbered = steps.filter((id) => id !== "review")
  const position = step ? steps.indexOf(step) : -1
  const back = () => {
    setErrors({})
    setStep(position > 0 ? steps[position - 1] : null)
  }
  const props = { draft, set, errors }

  return (
    <main className="mint ob">
      <form className="ob-screen" onSubmit={submit} noValidate>
        {step && step !== "review" && (
          <>
            <div className="ob-bar" aria-hidden="true">
              {numbered.map((id, i) => (
                <i key={id} data-done={i <= position || undefined} />
              ))}
            </div>
            <p className="ob-count">
              Step {position + 1} of {numbered.length}
            </p>
          </>
        )}
        {step === null && (
          <>
            <h1>Set up your workspace</h1>
            <p>Takes a few minutes. You can change things later.</p>
            {(
              [
                [
                  "full",
                  "Full setup",
                  "Profile, term, attendance, subjects, timetable",
                ],
                ["quick", "Quick setup", "Profile and subjects only"],
              ] as const
            ).map(([path, title, text]) => (
              <button
                key={path}
                type="button"
                className="ob-card ob-choice"
                aria-pressed={draft.path === path}
                onClick={() => set({ path })}
              >
                <b>{title}</b>
                <span>{text}</span>
              </button>
            ))}
          </>
        )}
        {step === "about" && <AboutStep {...props} />}
        {step === "term" && <TermStep {...props} />}
        {step === "subjects" && <SubjectsStep {...props} />}
        {step === "timetable" && <TimetableStep {...props} />}
        {step === "review" && <ReviewStep draft={draft} edit={setStep} />}
        <div className="ob-end">
          {failure && (
            <em role="alert">{failure}</em>
          )}
          <button className="ob-button" disabled={busy}>
            {step === null
              ? "Start"
              : step === "review"
                ? busy
                  ? "Saving..."
                  : "Finish setup"
                : "Continue"}
          </button>
          {(step === "term" || step === "timetable") && (
            <button type="button" className="ob-link" onClick={skip}>
              Skip for now
            </button>
          )}
          {step && (
            <button
              type="button"
              className="ob-link"
              disabled={busy}
              onClick={back}
            >
              Back
            </button>
          )}
        </div>
      </form>
    </main>
  )
}
```

- [ ] **Step 8: `onboarding.css`**

```css
.mint.ob {
  --ob-bg: #eef7f2;
  --ob-ink: #17201c;
  --ob-mute: #54605a;
  --ob-line: #d8e6de;
  --ob-on: #0d1f17;
  --ob-shadow: 0 4px 14px rgb(20 80 55 / 0.08);
  min-height: 100dvh;
  display: flex;
  justify-content: center;
  padding: 24px 18px;
  background: var(--ob-bg);
  color: var(--ob-ink);
  color-scheme: light;
}
.ob-screen {
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ob h1 {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 800;
  line-height: 1.1;
}
.ob h2 {
  font-weight: 700;
}
.ob em {
  display: block;
  color: rgb(170 52 41);
  font-size: 13px;
  font-style: normal;
}
.ob-count,
.ob-field > span {
  color: var(--ob-mute);
  font-size: 12px;
}
.ob-bar {
  display: flex;
  gap: 5px;
}
.ob-bar i {
  flex: 1;
  height: 6px;
  border-radius: 6px;
  background: #fff;
  border: 1px solid var(--ob-line);
}
.ob-bar i[data-done] {
  background: rgb(var(--m-mint));
  border-color: rgb(var(--m-mint));
}
.ob-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.ob-field input,
.ob-field select {
  width: 100%;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid var(--ob-line);
  border-radius: 20px;
  background: #fff;
  color: var(--ob-ink);
  font-size: 16px;
}
.ob-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px;
}
.ob-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ob-chip {
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid var(--ob-line);
  border-radius: 99px;
  background: #fff;
}
.ob-chip[aria-pressed="true"],
.ob-button {
  background: rgb(var(--m-mint));
  border-color: rgb(var(--m-mint));
  color: var(--ob-on);
  font-weight: 700;
}
.ob-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 14px 16px;
  border: 1px solid var(--ob-line);
  border-radius: 20px;
  background: #fff;
  box-shadow: var(--ob-shadow);
  text-align: left;
  overflow-wrap: anywhere;
}
.ob-card header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.ob-choice[aria-pressed="true"] {
  border: 2px solid rgb(var(--m-mint));
}
.ob-add {
  min-height: 44px;
  border: 1px dashed rgb(var(--m-mint));
  border-radius: 99px;
  color: var(--ob-mute);
}
.ob-end {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 12px;
}
.ob-button {
  min-height: 50px;
  border-radius: 99px;
  box-shadow: var(--ob-shadow);
}
.ob-button:disabled {
  opacity: 0.6;
}
.ob-link {
  min-height: 32px;
  color: var(--ob-mute);
  text-decoration: underline;
}
.ob :focus-visible {
  outline: 3px solid var(--ob-ink);
  outline-offset: 2px;
}
.ob-ring {
  align-self: center;
  width: 104px;
  height: 104px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: conic-gradient(
    rgb(var(--m-mint)) calc(var(--pct) * 1%),
    #fff 0
  );
}
.ob-ring b {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--ob-bg);
  font-size: 20px;
}
.ob-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
```

- [ ] **Step 9: Route, `frontend/src/app/onboarding/page.tsx`**

```tsx
import type { Metadata } from "next"
import { OnboardingFlow } from "@/features/onboarding/components/onboarding-flow"

export const metadata: Metadata = {
  title: "Set up your workspace",
  robots: { index: false, follow: false },
}

export default function OnboardingPage() {
  return <OnboardingFlow />
}
```

- [ ] **Step 10: Open the route in development**

In `frontend/next.config.mjs` replace

```js
  ...(process.env.NODE_ENV === "development" ? [] : ["workspace"]),
```

with

```js
  ...(process.env.NODE_ENV === "development" ? [] : ["workspace", "onboarding"]),
```

and delete the later `"onboarding",` entry at the end of the array.

- [ ] **Step 11: Check**

Run: `npx prettier --write frontend/src/features/onboarding frontend/src/app/onboarding && npm run lint && (cd frontend && npx tsc --noEmit) && npm run test -w frontend`
Expected: no lint or type errors, all tests pass.

- [ ] **Step 12: Commit**

```bash
git add frontend/src/features/onboarding frontend/src/app/onboarding frontend/next.config.mjs
git commit -m "feat: web onboarding screens in Mint"
```

---

### Task 3: Send new students from the workspace to onboarding

**Files:**
- Modify: `frontend/src/features/onboarding/draft.ts`, `draft.test.ts`
- Modify: `frontend/src/features/workspace/use-workspace.ts`
- Modify: `frontend/src/features/workspace/workspace.tsx` (`WorkspaceScreen`)

**Interfaces:**
- Produces: `needsOnboarding(state: { preview: boolean; subjectsLoaded: boolean; count: number }): boolean`; `useWorkspace()` also returns `subjectsLoaded: boolean`.

`/onboarding` is retired in production but so is `/workspace`, so the redirect cannot be reached there.

- [ ] **Step 1: Failing test, append to `draft.test.ts` and add `needsOnboarding` to its import**

```ts
describe("needsOnboarding", () => {
  it("redirects only a loaded, empty, real account", () => {
    const base = { preview: false, subjectsLoaded: true, count: 0 }
    expect(needsOnboarding(base)).toBe(true)
    expect(needsOnboarding({ ...base, preview: true })).toBe(false)
    expect(needsOnboarding({ ...base, subjectsLoaded: false })).toBe(false)
    expect(needsOnboarding({ ...base, count: 2 })).toBe(false)
  })
})
```

- [ ] **Step 2: Run, expect failure**

Run: `npm run test -w frontend -- onboarding/draft`
Expected: FAIL, `needsOnboarding is not a function`.

- [ ] **Step 3: Add to `draft.ts`**

```ts
export function needsOnboarding(state: {
  preview: boolean
  subjectsLoaded: boolean
  count: number
}) {
  return !state.preview && state.subjectsLoaded && state.count === 0
}
```

- [ ] **Step 4: `use-workspace.ts`**

Next to the other state:

```ts
  const [subjectsLoaded, setSubjectsLoaded] = useState(false)
```

In `load`, directly before the final `setReady(true)` of the account branch:

```ts
    setSubjectsLoaded(
      results[0].status === "fulfilled" && Array.isArray(results[0].value)
    )
```

Add `subjectsLoaded,` to the returned object after `ready,`.

- [ ] **Step 5: `workspace.tsx`**

Add imports (keep existing ones; add `useRouter` and `useEffect` only if not already imported):

```ts
import { useRouter } from "next/navigation"
import { needsOnboarding } from "@/features/onboarding/draft"
```

In `WorkspaceScreen`, after `const w = useWorkspace(preview)`:

```ts
  const router = useRouter()
  const sendToOnboarding = needsOnboarding({
    preview,
    subjectsLoaded: w.subjectsLoaded,
    count: w.data.subjects.length,
  })
  useEffect(() => {
    if (sendToOnboarding) router.replace("/onboarding")
  }, [sendToOnboarding, router])
```

A student who deletes their last subject is sent to onboarding too. That is intended: the API creates subjects again only when none exist.

- [ ] **Step 6: Check and commit**

Run: `npm run lint && (cd frontend && npx tsc --noEmit) && npm run test -w frontend`
Expected: clean, all pass.

```bash
git add frontend/src/features
git commit -m "feat: send students without subjects to onboarding"
```

---

### Task 4: Build and walk through

**Files:**
- Modify: `docs/PROJECT_STATUS.md` (one dated entry with what was and was not verified)

- [ ] **Step 1: Build**

Run: `npm run build`
Expected: success. `/onboarding` redirects to `/launching-soon` in this production build.

- [ ] **Step 2: Start against a local database**

Needs local Postgres on port 5433. Run: `VESPOR_DEV_DB=vespor_onboarding npm run dev:local`

- [ ] **Step 3: Walk in the browser at `http://localhost:3100/onboarding`**

The dev bypass covers the API and middleware, not the Clerk browser session: `/workspace` shows "Sign in" unless someone is signed in to Clerk in that browser (data still comes from the local dev user). `/onboarding` needs no session. Check saved data at `/api/subjects` and `/api/class-slots`. Items that need `/workspace` need the founder to sign in on the local page; if that does not happen, record them as unverified.

1. Full setup with term and two classes, Finish, land on `/workspace`; `/api/subjects` and `/api/class-slots` return them, and each slot has `effectiveFrom` equal to the term start. Signed in: they show, with no back-filled catch-up classes.
2. Reload `/onboarding`: redirected to `/workspace`.
3. Fresh database (`VESPOR_DEV_DB=vespor_onboarding_quick`): Quick setup, Finish. Signed in: before finishing, `/workspace` redirects to `/onboarding`.
4. Skip term: no timetable step. Reload mid-way: entries are still there.
5. Invalid end date and class time show messages and block Continue.
6. Width 320px: no horizontal scroll.

- [ ] **Step 4: Record results and commit**

```bash
git add docs/PROJECT_STATUS.md
git commit -m "docs: record web onboarding verification"
```

Push and PR only when the founder asks.
