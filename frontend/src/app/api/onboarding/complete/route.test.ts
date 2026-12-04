import { beforeEach, describe, expect, it, vi } from "vitest"
import { POST } from "./route"

const m = vi.hoisted(() => ({
  upsert: vi.fn(),
  subjectCount: vi.fn(),
  semesterFind: vi.fn(),
  semesterCreate: vi.fn(),
  semesterUpdate: vi.fn(),
  subjectCreate: vi.fn(),
}))
vi.mock("@/lib/auth/api-auth", () => ({
  serviceConfigured: () => true,
  getOrCreateCurrentUser: async () => ({ id: "student-a" }),
}))
vi.mock("@/lib/auth/rate-limit", () => ({
  checkRateLimit: () => ({ allowed: true }),
  rateLimitResponse: vi.fn(),
  RATE_LIMITS: { write: { limit: 20, windowMs: 60000 } },
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { update: vi.fn() },
    studentProfile: { upsert: m.upsert },
    subject: { count: m.subjectCount },
    $transaction: async (run: (tx: unknown) => unknown) =>
      run({
        semester: {
          findFirst: m.semesterFind,
          create: m.semesterCreate,
          update: m.semesterUpdate,
        },
        subject: { create: m.subjectCreate },
        classSlot: { create: vi.fn() },
      }),
  },
}))

const send = (body: unknown) =>
  POST(
    new Request("http://localhost/api/onboarding/complete", {
      method: "POST",
      body: JSON.stringify(body),
    })
  )

const withTerm = {
  term: {
    name: "Semester 3",
    number: 3,
    startDate: "2026-12-01",
    endDate: "2027-04-30",
  },
  subjects: [{ name: "Maths" }],
}

beforeEach(() => {
  vi.clearAllMocks()
  m.subjectCount.mockResolvedValue(0)
  m.semesterFind.mockResolvedValue(null)
  m.semesterCreate.mockResolvedValue({ id: "new-term" })
  m.semesterUpdate.mockResolvedValue({ id: "old-term" })
  m.subjectCreate.mockResolvedValue({ id: "s1" })
})

describe("re-running onboarding", () => {
  it("keeps saved profile answers when fields are left blank", async () => {
    expect((await send({ subjects: [] })).status).toBe(200)
    expect(m.upsert.mock.calls[0][0].update).toEqual({})
  })

  it("updates the answers that were sent", async () => {
    await send({ branch: "CSE", year: 2, batch: "2025-29" })
    expect(m.upsert.mock.calls[0][0].update).toEqual({
      branch: "CSE",
      year: 2,
      batch: "2025-29",
    })
  })

  it("reuses a semester with the same number", async () => {
    m.semesterFind.mockResolvedValue({ id: "old-term" })
    await send(withTerm)
    expect(m.semesterFind.mock.calls[0][0].where).toEqual({
      userId: "student-a",
      number: 3,
      isArchived: false,
    })
    expect(m.semesterCreate).not.toHaveBeenCalled()
    expect(m.semesterUpdate.mock.calls[0][0].where).toEqual({ id: "old-term" })
    expect(m.subjectCreate.mock.calls[0][0].data.semesterId).toBe("old-term")
  })

  it("creates the semester when there is none", async () => {
    await send(withTerm)
    expect(m.semesterCreate).toHaveBeenCalledOnce()
    expect(m.subjectCreate.mock.calls[0][0].data.semesterId).toBe("new-term")
  })
})

describe("request limits", () => {
  const subjects = (count: number) =>
    Array.from({ length: count }, () => ({ name: "Maths" }))
  const slots = (count: number) =>
    Array.from({ length: count }, () => ({
      subjectIndex: 0,
      day: "MON",
      startTime: "09:00",
      endTime: "10:00",
    }))

  it("accepts 30 subjects and 80 classes", async () => {
    const res = await send({ subjects: subjects(30), slots: slots(80) })
    expect(res.status).toBe(200)
  })

  it("refuses 31 subjects or 81 classes", async () => {
    expect((await send({ subjects: subjects(31) })).status).toBe(400)
    const res = await send({ subjects: subjects(1), slots: slots(81) })
    expect(res.status).toBe(400)
    expect(m.upsert).not.toHaveBeenCalled()
  })
})
