import crypto from "node:crypto"
import { Prisma } from "@prisma/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PUT as updateNote } from "./notes/[id]/route"
import { POST as createBlock } from "./schedule/route"
import { PATCH as updateBlock } from "./schedule/[id]/route"
import { POST as razorpayWebhook } from "./webhooks/razorpay/route"

const m = vi.hoisted(() => ({
  subject: vi.fn(),
  task: vi.fn(),
  noteUpdate: vi.fn(),
  noteFind: vi.fn(),
  blockCreate: vi.fn(),
  blockUpdate: vi.fn(),
  blockFind: vi.fn(),
  subscriptionFind: vi.fn(),
  currentSubscription: vi.fn(),
  marker: vi.fn(),
  subscriptionUpsert: vi.fn(),
  userUpdate: vi.fn(),
}))
vi.mock("@/lib/auth/api-auth", () => ({
  serviceConfigured: () => true,
  getCurrentUserId: async () => "student-a",
}))
vi.mock("@/lib/auth/rate-limit", () => ({
  checkRateLimit: () => ({ allowed: true }),
  rateLimitResponse: vi.fn(),
  getClientIp: () => "127.0.0.1",
  RATE_LIMITS: {
    write: { limit: 20, windowMs: 60000 },
    autosave: { limit: 60, windowMs: 60000 },
    webhook: { limit: 120, windowMs: 60000 },
  },
}))
vi.mock("@/lib/idempotency", () => ({
  withIdempotency: (
    _req: Request,
    _user: string,
    _scope: string,
    run: () => unknown
  ) => run(),
}))
vi.mock("@/lib/payments/razorpay", () => ({
  getRazorpay: () => ({ subscriptions: { fetch: m.currentSubscription } }),
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    subject: { findFirst: m.subject },
    task: { findFirst: m.task },
    note: { updateMany: m.noteUpdate, findFirst: m.noteFind },
    scheduleBlock: {
      create: m.blockCreate,
      updateMany: m.blockUpdate,
      findFirst: m.blockFind,
    },
    subscription: { findFirst: m.subscriptionFind },
    $transaction: async (run: (tx: unknown) => unknown) =>
      run({
        processedWebhookEvent: { create: m.marker },
        subscription: { upsert: m.subscriptionUpsert },
        user: { update: m.userUpdate },
      }),
  },
}))
const params = () => ({ params: Promise.resolve({ id: "record-a" }) })
function req(body: unknown) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  })
}
beforeEach(() => {
  vi.resetAllMocks()
  m.subject.mockResolvedValue({ id: "subject-a" })
  m.task.mockResolvedValue({ id: "task-a" })
  m.noteUpdate.mockResolvedValue({ count: 1 })
  m.noteFind.mockResolvedValue({ id: "record-a" })
  m.blockCreate.mockResolvedValue({ id: "record-a" })
  m.blockFind.mockResolvedValue({ startTime: "09:00", endTime: "10:00" })
  m.blockUpdate.mockResolvedValue({ count: 1 })
  m.subscriptionFind.mockResolvedValue({ userId: "student-a" })
  m.currentSubscription.mockResolvedValue({ status: "cancelled" })
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "test-only-secret")
})
afterEach(() => vi.unstubAllEnvs())

describe("cross-user relationships", () => {
  it("rejects assigning a note to another student's subject", async () => {
    m.subject.mockResolvedValue(null)
    expect(
      (await updateNote(req({ subjectId: "foreign" }), params())).status
    ).toBe(404)
    expect(m.subject).toHaveBeenCalledWith({
      where: { id: "foreign", userId: "student-a" },
      select: { id: true },
    })
    expect(m.noteUpdate).not.toHaveBeenCalled()
  })
  it("permits an owned subject and scopes the note response", async () => {
    expect(
      (await updateNote(req({ subjectId: "subject-a" }), params())).status
    ).toBe(200)
    expect(m.noteFind).toHaveBeenCalledWith({
      where: { id: "record-a", userId: "student-a" },
    })
  })
  it("permits clearing a note subject", async () => {
    expect((await updateNote(req({ subjectId: null }), params())).status).toBe(
      200
    )
    expect(m.subject).not.toHaveBeenCalled()
    expect(m.noteUpdate.mock.calls[0][0].data.subjectId).toBeNull()
  })
  const block = {
    date: "2026-11-30",
    label: "Study",
    startTime: "09:00",
    endTime: "10:00",
  }
  it("rejects a foreign schedule subject", async () => {
    m.subject.mockResolvedValue(null)
    expect(
      (await createBlock(req({ ...block, subjectId: "foreign" }))).status
    ).toBe(404)
    expect(m.blockCreate).not.toHaveBeenCalled()
  })
  it("rejects a foreign schedule task", async () => {
    m.task.mockResolvedValue(null)
    expect(
      (await createBlock(req({ ...block, taskId: "foreign" }))).status
    ).toBe(404)
    expect(m.task).toHaveBeenCalledWith({
      where: { id: "foreign", userId: "student-a" },
      select: { id: true },
    })
    expect(m.blockCreate).not.toHaveBeenCalled()
  })
  it("creates a block with owned references", async () => {
    expect(
      (
        await createBlock(
          req({ ...block, subjectId: "subject-a", taskId: "task-a" })
        )
      ).status
    ).toBe(201)
    expect(m.blockCreate.mock.calls[0][0].data.userId).toBe("student-a")
  })
})

describe("partial schedule time updates", () => {
  it.each([{ startTime: "10:30" }, { endTime: "08:30" }])(
    "rejects an inverted interval %j",
    async (body) => {
      expect((await updateBlock(req(body), params())).status).toBe(400)
      expect(m.blockUpdate).not.toHaveBeenCalled()
    }
  )
  it("rejects a missing or foreign block", async () => {
    m.blockFind.mockResolvedValue(null)
    expect(
      (await updateBlock(req({ startTime: "08:30" }), params())).status
    ).toBe(404)
    expect(m.blockUpdate).not.toHaveBeenCalled()
  })
  it("allows a valid one-sided update", async () => {
    expect(
      (await updateBlock(req({ startTime: "08:30" }), params())).status
    ).toBe(200)
    expect(m.blockUpdate.mock.calls[0][0].where).toEqual({
      id: "record-a",
      userId: "student-a",
    })
  })
})

describe("Razorpay signed-body replay protection", () => {
  function delivery(body: string, eventId?: string, signature?: string) {
    const headers: Record<string, string> = {
      "x-razorpay-signature":
        signature ??
        crypto
          .createHmac("sha256", "test-only-secret")
          .update(body)
          .digest("hex"),
    }
    if (eventId) headers["x-razorpay-event-id"] = eventId
    return new Request("http://localhost/api/webhooks/razorpay", {
      method: "POST",
      body,
      headers,
    })
  }
  const payload = (status: string) =>
    JSON.stringify({
      event: `subscription.${status}`,
      payload: { subscription: { entity: { id: "sub-a", status } } },
    })
  it("cannot replay a signed body by replacing the unsigned event header", async () => {
    const seen = new Set<string>()
    m.marker.mockImplementation(
      async ({ data }: { data: { eventId: string } }) => {
        if (seen.has(data.eventId))
          throw new Prisma.PrismaClientKnownRequestError("Duplicate", {
            code: "P2002",
            clientVersion: "test",
          })
        seen.add(data.eventId)
      }
    )
    m.currentSubscription.mockResolvedValueOnce({ status: "active" })
    const active = payload("active")
    expect((await razorpayWebhook(delivery(active, "original"))).status).toBe(
      200
    )
    expect(
      (await razorpayWebhook(delivery(payload("cancelled"), "cancel"))).status
    ).toBe(200)
    expect(
      (await razorpayWebhook(delivery(active, "attacker-changed"))).status
    ).toBe(200)
    expect((await razorpayWebhook(delivery(active))).status).toBe(200)
    expect(m.subscriptionUpsert).toHaveBeenCalledTimes(2)
    expect(m.userUpdate.mock.calls[1][0].data.plan).toBe("FREE")
  })
  it("never re-grants Pro for an unseen old active payload when the provider is cancelled", async () => {
    expect(
      (await razorpayWebhook(delivery(payload("active"), "old-unseen-event")))
        .status
    ).toBe(200)
    expect(m.userUpdate.mock.calls[0][0].data.plan).toBe("FREE")
  })
  it("rejects an invalid signature before any DB access", async () => {
    expect(
      (await razorpayWebhook(delivery(payload("active"), "x", "bad"))).status
    ).toBe(400)
    expect(m.subscriptionFind).not.toHaveBeenCalled()
    expect(m.marker).not.toHaveBeenCalled()
  })
})
