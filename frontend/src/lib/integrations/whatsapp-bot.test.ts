import { beforeEach, describe, expect, it, vi } from "vitest"
import { handleIncoming } from "./whatsapp-bot"
const m = vi.hoisted(() => ({ user: vi.fn(), note: vi.fn(), answer: vi.fn() }))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    whatsappAccount: {
      findUnique: async () => ({ verified: true, userId: "a" }),
    },
    user: { findUnique: m.user },
    note: { create: m.note },
  },
}))
vi.mock("@/lib/ai/bot-answer", () => ({ answerBotQuestion: m.answer }))
beforeEach(() => {
  vi.resetAllMocks()
  m.user.mockResolvedValue({ plan: "FREE" })
})
describe("WhatsApp current entitlement", () => {
  it("does not save or run AI for a downgraded linked account", async () => {
    expect(await handleIncoming("phone", "save private note")).toContain(
      "Student Pro"
    )
    expect(await handleIncoming("phone", "ask question")).toContain(
      "Student Pro"
    )
    expect(m.note).not.toHaveBeenCalled()
    expect(m.answer).not.toHaveBeenCalled()
  })
  it("allows a current Pro account to use metered AI", async () => {
    m.user.mockResolvedValue({ plan: "PRO" })
    m.answer.mockResolvedValue("Answer")
    expect(await handleIncoming("phone", "ask question")).toBe("Answer")
    expect(m.answer).toHaveBeenCalledWith("a", "question")
  })
})
