import { describe, expect, it } from "vitest"
import {
  DRAFT_KEY,
  draftKey,
  emptyDraft,
  needsOnboarding,
  stepAfter,
  prefill,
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

describe("subject errors", () => {
  it("keys a credits error apart from the name error", () => {
    const d = filled()
    d.subjects[0].credits = "99"
    const errors = validateStep(d, "subjects")
    expect(errors["a.credits"]).toBe(
      "Credits must be a whole number from 0 to 30."
    )
    expect(errors.a).toBeUndefined()
  })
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
    const term = {
      number: "21",
      startDate: "2027-01-02",
      endDate: "2027-01-02",
    }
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
  const { subjects, slots, term } = filled()
  it.each([
    { subjects: [null] },
    { subjects: [{}] },
    { subjects: [{ ...subjects[0], credits: 4 }] },
    { slots: [null] },
    { slots: [{}] },
    { slots: [{ ...slots[0], room: null }] },
    { slots: [{ ...slots[0], day: "XYZ" }] },
    { term: {} },
    { term: { ...term, number: 3 } },
    { path: "x" },
    { stream: "x" },
  ])("rejects a malformed draft: %j", (bad) => {
    expect(readDraft(JSON.stringify({ ...filled(), ...bad }))).toBeNull()
  })
  it("accepts a quick draft with no stream", () => {
    const d: Draft = { ...filled(), path: "quick", stream: "" }
    expect(readDraft(JSON.stringify(d))).toEqual(d)
  })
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

describe("needsOnboarding", () => {
  it("redirects only a loaded, empty, real account", () => {
    const base = { preview: false, subjectsLoaded: true, count: 0 }
    expect(needsOnboarding(base)).toBe(true)
    expect(needsOnboarding({ ...base, preview: true })).toBe(false)
    expect(needsOnboarding({ ...base, subjectsLoaded: false })).toBe(false)
    expect(needsOnboarding({ ...base, count: 2 })).toBe(false)
  })
})

describe("draftKey", () => {
  it("gives each account its own key", () => {
    expect(draftKey("u1")).not.toBe(draftKey("u2"))
    expect(draftKey("u1")).not.toBe(DRAFT_KEY)
    expect(draftKey("u1")).toBe(`${DRAFT_KEY}.u1`)
  })
})

describe("prefill", () => {
  it("fills the draft from a saved profile", () => {
    const d = prefill(emptyDraft(), {
      university: { name: "IIT Bombay" },
      stream: "MEDICAL",
      year: 2,
      branch: "CSE",
      batch: "2025-29",
      minAttendancePct: 80,
    })
    expect(d).toMatchObject({
      college: "IIT Bombay",
      stream: "MEDICAL",
      year: "2",
      branch: "CSE",
      batch: "2025-29",
      attendance: 80,
    })
  })

  it("keeps defaults for what was never saved", () => {
    expect(prefill(emptyDraft(), null)).toEqual(emptyDraft())
    expect(prefill(emptyDraft(), { stream: "COMMERCE", year: null })).toEqual(
      emptyDraft()
    )
  })

  it("keeps a saved choice of no attendance rule", () => {
    expect(prefill(emptyDraft(), { minAttendancePct: null }).attendance).toBe(
      null
    )
  })
})

describe("stepAfter", () => {
  it("moves on to the next step", () => {
    expect(stepAfter(filled(), "about", false)).toBe("term")
  })

  it("returns to review after an edit", () => {
    expect(stepAfter(filled(), "about", true)).toBe("review")
    expect(stepAfter(filled(), "subjects", true)).toBe("review")
  })
})

describe("limits", () => {
  const subjects = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      id: `s${i}`,
      name: "Maths",
      code: "",
      credits: "",
    }))
  const slots = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      ...filled().slots[0],
      id: `c${i}`,
    }))

  it("allows 30 subjects and refuses 31", () => {
    const at = { ...filled(), subjects: subjects(30) }
    expect(validateStep(at, "subjects").subjects).toBeUndefined()
    const over = { ...filled(), subjects: subjects(31) }
    expect(validateStep(over, "subjects").subjects).toBe("30 subjects at most.")
  })

  it("allows 80 classes and refuses 81", () => {
    const at = { ...filled(), slots: slots(80) }
    expect(validateStep(at, "timetable").slots).toBeUndefined()
    const over = { ...filled(), slots: slots(81) }
    expect(validateStep(over, "timetable").slots).toBe("80 classes at most.")
  })

  it.each([
    ["0", false],
    ["1", true],
    ["10", true],
    ["11", false],
  ])("year %s is valid: %s", (year, valid) => {
    const errors = validateStep({ ...filled(), year }, "about")
    expect(!errors.year).toBe(valid)
  })

  it.each([
    ["0", false],
    ["1", true],
    ["20", true],
    ["21", false],
  ])("semester %s is valid: %s", (number, valid) => {
    const term = { ...filled().term, number }
    const errors = validateStep({ ...filled(), term }, "term")
    expect(!errors.number).toBe(valid)
  })

  it.each([
    ["0", true],
    ["30", true],
    ["31", false],
    ["2.5", false],
  ])("credits %s are valid: %s", (credits, valid) => {
    const d = filled()
    d.subjects[0].credits = credits
    expect(!validateStep(d, "subjects")["a.credits"]).toBe(valid)
  })
})
