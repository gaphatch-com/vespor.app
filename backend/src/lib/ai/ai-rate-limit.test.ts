import { beforeEach, describe, expect, it, vi } from "vitest"
import { logAiUsage } from "./ai-rate-limit"

const m = vi.hoisted(() => ({
  lock: vi.fn(),
  user: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: async (run: (tx: unknown) => unknown) =>
      run({
        $queryRaw: m.lock,
        user: { findUnique: m.user },
        aiUsageLog: { count: m.count, create: m.create },
      }),
  },
}))
beforeEach(() => {
  vi.resetAllMocks()
  m.user.mockResolvedValue({ plan: "FREE" })
  m.count.mockResolvedValue(2)
  m.create.mockResolvedValue({ id: "reservation" })
})
describe("atomic AI reservations", () => {
  it("locks before reading the plan and counting then creates within the transaction", async () => {
    expect(await logAiUsage("student-a", "quiz", 0)).toEqual({
      id: "reservation",
    })
    expect(m.lock.mock.invocationCallOrder[0]).toBeLessThan(
      m.user.mock.invocationCallOrder[0]
    )
    expect(m.count.mock.invocationCallOrder[0]).toBeLessThan(
      m.create.mock.invocationCallOrder[0]
    )
    expect(m.lock.mock.calls[0][1]).toBe("student-a")
  })
  it("does not create a reservation after the free generation quota is exhausted", async () => {
    m.count.mockResolvedValue(3)
    expect(await logAiUsage("student-a", "quiz", 0)).toBeNull()
    expect(m.create).not.toHaveBeenCalled()
  })
  it("uses the separate chat quota", async () => {
    m.count.mockResolvedValue(24)
    expect(await logAiUsage("student-a", "chat", 0)).toEqual({
      id: "reservation",
    })
    expect(m.count.mock.calls[0][0].where.feature).toBe("chat")
    m.count.mockResolvedValue(25)
    expect(await logAiUsage("student-a", "chat", 0)).toBeNull()
    expect(m.create).toHaveBeenCalledTimes(1)
  })
  it("uses the current database plan", async () => {
    m.user.mockResolvedValue({ plan: "PRO" })
    expect(await logAiUsage("student-a", "quiz", 0)).toEqual({
      id: "reservation",
    })
    expect(m.count).not.toHaveBeenCalled()
  })
  it("fails closed for a deleted account", async () => {
    m.user.mockResolvedValue(null)
    expect(await logAiUsage("student-a", "quiz", 0)).toBeNull()
    expect(m.create).not.toHaveBeenCalled()
  })
})
