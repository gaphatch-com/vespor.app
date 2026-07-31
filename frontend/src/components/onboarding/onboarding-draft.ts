import type { StreamValue } from "@/components/shared/stream-picker"

// The draft is every answer the wizard collects, in one persistable object.
// It lives in localStorage keyed by clerkId until POST /api/onboarding/complete
// succeeds, so a refresh at step 8 no longer costs the student everything.

export type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN"

export type DraftSubject = { name: string; code: string; creditHours: string }

export type DraftSlot = {
  subjectIndex: number
  day: DayOfWeek
  startTime: string
  endTime: string
  room: string
}

export type OnboardingDraft = {
  step: number
  maxStepReached: number
  mode: string
  stream: StreamValue | null
  search: string
  universityId: string | null
  universityName: string
  branch: string
  batch: string
  year: number | null
  gradeScaleId: string | null
  minAttendancePct: number | null
  labelType: string
  termNumber: number
  termStart: string
  termEnd: string
  termSkipped: boolean
  subjects: DraftSubject[]
  slots: DraftSlot[]
}

export const STEPS = [
  { id: "mode", label: "Mode", optional: false },
  { id: "stream", label: "Stream", optional: false },
  { id: "college", label: "College", optional: false },
  { id: "branch", label: "Branch", optional: false },
  { id: "year", label: "Year", optional: false },
  { id: "grading", label: "Grading", optional: true },
  { id: "term", label: "Term", optional: true },
  { id: "subjects", label: "Subjects", optional: false },
  { id: "timetable", label: "Timetable", optional: true },
] as const

export const TOTAL_STEPS = STEPS.length

/**
 * yyyy-mm-dd in the user's LOCAL calendar. The old wizard used
 * `toISOString().slice(0, 10)` (UTC), which put every IST student's term
 * start on *yesterday* whenever they onboarded before 05:30.
 */
export function localDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function defaultTermDates(): { start: string; end: string } {
  const start = new Date()
  const end = new Date(start)
  end.setMonth(end.getMonth() + 5)
  return { start: localDate(start), end: localDate(end) }
}

export function makeEmptyDraft(): OnboardingDraft {
  const term = defaultTermDates()
  return {
    step: 0,
    maxStepReached: 0,
    mode: "student",
    stream: null,
    search: "",
    universityId: null,
    universityName: "",
    branch: "",
    batch: "",
    year: null,
    gradeScaleId: null,
    minAttendancePct: 75,
    labelType: "semester",
    termNumber: 1,
    termStart: term.start,
    termEnd: term.end,
    termSkipped: false,
    subjects: [],
    slots: [],
  }
}

// Versioned so a future draft-shape change can abandon old blobs cleanly.
const STORAGE_PREFIX = "vespor:onboarding:v1:"

/** One draft per account: keyed by clerkId ("anon" before keys exist). */
export function draftStorageKey(clerkId: string | null | undefined): string {
  return `${STORAGE_PREFIX}${clerkId ?? "anon"}`
}

export function saveDraft(key: string, draft: OnboardingDraft): void {
  try {
    localStorage.setItem(key, JSON.stringify(draft))
  } catch {
    // Private mode / quota — persistence is best-effort, never fatal.
  }
}

export function restoreDraft(key: string): OnboardingDraft | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft> | null
    if (!parsed || typeof parsed !== "object") return null
    if (typeof parsed.step !== "number" || !Array.isArray(parsed.subjects)) {
      return null
    }
    const step = Math.min(Math.max(0, Math.trunc(parsed.step)), TOTAL_STEPS - 1)
    const maxRaw =
      typeof parsed.maxStepReached === "number"
        ? Math.trunc(parsed.maxStepReached)
        : step
    return {
      ...makeEmptyDraft(),
      ...parsed,
      step,
      maxStepReached: Math.min(Math.max(step, maxRaw), TOTAL_STEPS - 1),
      subjects: parsed.subjects.filter(
        (s): s is DraftSubject => typeof s?.name === "string"
      ),
      slots: Array.isArray(parsed.slots)
        ? parsed.slots.map((s) => ({
            ...s,
            room: typeof s.room === "string" ? s.room : "",
          }))
        : [],
    }
  } catch {
    return null
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}
