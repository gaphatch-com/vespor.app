export const DRAFT_KEY = "vespor.onboarding.draft"
export const draftKey = (userId: string) => `${DRAFT_KEY}.${userId}`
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
        errors[`${s.id}.credits`] =
          "Credits must be a whole number from 0 to 30."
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

// A step opened from Review goes straight back there.
export function stepAfter(d: Draft, from: StepId, fromReview: boolean): StepId {
  if (fromReview) return "review"
  const all = stepsFor(d)
  return all[all.indexOf(from) + 1]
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

const hasStrings = (value: unknown, keys: string[]) =>
  typeof value === "object" &&
  value !== null &&
  keys.every(
    (key) => typeof (value as Record<string, unknown>)[key] === "string"
  )

function validContents(d: Draft) {
  return (
    (d.path === "full" || d.path === "quick") &&
    (d.stream === "" || STREAMS.some(([value]) => value === d.stream)) &&
    hasStrings(d.term, ["number", "startDate", "endDate"]) &&
    d.subjects.every((s) => hasStrings(s, ["id", "name", "code", "credits"])) &&
    d.slots.every(
      (s) =>
        hasStrings(s, ["id", "subjectId", "startTime", "endTime", "room"]) &&
        DAYS.includes(s.day)
    )
  )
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
    return shaped && validContents(value) ? (value as Draft) : null
  } catch {
    return null
  }
}

export type SavedProfile = {
  university?: { name: string } | null
  stream?: string | null
  year?: number | null
  branch?: string | null
  batch?: string | null
  minAttendancePct?: number | null
}

// A student who has a profile but no subjects sees onboarding again: start from
// what they already told us.
export function prefill(d: Draft, saved: SavedProfile | null | undefined) {
  if (!saved) return d
  return {
    ...d,
    college: saved.university?.name ?? d.college,
    stream: STREAMS.find(([value]) => value === saved.stream)?.[0] ?? d.stream,
    year: saved.year ? String(saved.year) : d.year,
    branch: saved.branch ?? d.branch,
    batch: saved.batch ?? d.batch,
    attendance:
      saved.minAttendancePct === undefined
        ? d.attendance
        : saved.minAttendancePct,
  }
}

export function needsOnboarding(state: {
  preview: boolean
  subjectsLoaded: boolean
  count: number
}) {
  return !state.preview && state.subjectsLoaded && state.count === 0
}
