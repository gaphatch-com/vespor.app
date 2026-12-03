import { beforeEach, describe, expect, it, vi } from "vitest"
import { POST } from "./route"
import { PUT } from "./[id]/route"

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  subject: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  find: vi.fn(),
}))

vi.mock("@/lib/auth/api-auth", () => ({
  serviceConfigured: () => true,
  getCurrentUserId: mocks.user,
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    subject: { findFirst: mocks.subject },
    task: {
      create: mocks.create,
      updateMany: mocks.update,
      findFirst: mocks.find,
    },
  },
}))
vi.mock("@/lib/auth/rate-limit", () => ({
  checkRateLimit: () => ({ allowed: true }),
  rateLimitResponse: vi.fn(),
  RATE_LIMITS: { write: { limit: 20, windowMs: 60000 } },
}))
vi.mock("@/lib/idempotency", () => ({
  withIdempotency: (
    _req: Request,
    _user: string,
    _scope: string,
    run: () => unknown
  ) => run(),
}))

function request(body: unknown) {
  return new Request("http://localhost/api/tasks/task-a", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}
const params = () => ({ params: Promise.resolve({ id: "task-a" }) })

beforeEach(() => {
  vi.resetAllMocks()
  mocks.user.mockResolvedValue("student-a")
  mocks.subject.mockResolvedValue({ id: "subject-a" })
  mocks.update.mockResolvedValue({ count: 1 })
  mocks.find.mockResolvedValue({ id: "task-a" })
  mocks.create.mockResolvedValue({ id: "task-a" })
})

describe("task ownership", () => {
  it("rejects a subject owned by another student before updating", async () => {
    mocks.subject.mockResolvedValue(null)
    const result = await PUT(
      request({ subjectId: "student-b-subject" }),
      params()
    )
    expect(result.status).toBe(404)
    expect(mocks.subject).toHaveBeenCalledWith({
      where: { id: "student-b-subject", userId: "student-a" },
      select: { id: true },
    })
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("scopes both the write and response lookup to the caller", async () => {
    expect(
      (await PUT(request({ subjectId: "subject-a" }), params())).status
    ).toBe(200)
    expect(mocks.update.mock.calls[0][0].where).toEqual({
      id: "task-a",
      userId: "student-a",
    })
    expect(mocks.find).toHaveBeenCalledWith({
      where: { id: "task-a", userId: "student-a" },
    })
  })

  it("cannot update another student's task", async () => {
    mocks.update.mockResolvedValue({ count: 0 })
    expect((await PUT(request({ completed: true }), params())).status).toBe(404)
    expect(mocks.find).not.toHaveBeenCalled()
  })

  it("requires authentication", async () => {
    mocks.user.mockResolvedValue(null)
    expect((await PUT(request({ completed: true }), params())).status).toBe(401)
    expect(mocks.update).not.toHaveBeenCalled()
  })
})

describe("task input validation", () => {
  it.each(["tomorrow", "2026-02-30T12:00:00Z", "2026-11-30T25:00:00Z"])(
    "rejects invalid deadline %s on create and update",
    async (dueAt) => {
      expect((await POST(request({ title: "Lab", dueAt }))).status).toBe(400)
      expect((await PUT(request({ dueAt }), params())).status).toBe(400)
      expect(mocks.create).not.toHaveBeenCalled()
      expect(mocks.update).not.toHaveBeenCalled()
    }
  )

  it("rejects an empty update title", async () => {
    expect((await PUT(request({ title: "  " }), params())).status).toBe(400)
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it.each([null, ""])(
    "allows clearing deadline and subject (%s)",
    async (empty) => {
      expect(
        (await PUT(request({ dueAt: empty, subjectId: empty }), params()))
          .status
      ).toBe(200)
      expect(mocks.subject).not.toHaveBeenCalled()
      expect(mocks.update.mock.calls[0][0].data).toMatchObject({
        dueAt: null,
        subjectId: null,
      })
    }
  )

  it.each(["2026-11-30T12:00:00Z", "2026-11-30T17:30:00+05:30"])(
    "accepts a timestamp with timezone %s",
    async (dueAt) => {
      expect((await POST(request({ title: "Lab", dueAt }))).status).toBe(201)
      expect((await PUT(request({ dueAt }), params())).status).toBe(200)
      expect(mocks.update.mock.calls[0][0].data.dueAt.toISOString()).toBe(
        "2026-11-30T12:00:00.000Z"
      )
    }
  )
})
