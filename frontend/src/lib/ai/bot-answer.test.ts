import { beforeEach, describe, expect, it, vi } from "vitest"
import { answerBotQuestion } from "./bot-answer"
const m = vi.hoisted(() => ({
  generate: vi.fn(),
  reserve: vi.fn(),
  budget: vi.fn(),
  record: vi.fn(),
  release: vi.fn(),
}))
vi.mock("@/lib/ai/client", () => ({
  aiConfigured: () => true,
  generateJson: m.generate,
}))
vi.mock("@/lib/ai/ai-rate-limit", () => ({
  checkGlobalAiBudget: m.budget,
  logAiUsage: m.reserve,
  recordAiTokens: m.record,
  releaseAiUsage: m.release,
}))
vi.mock("@/lib/auth/rate-limit", () => ({
  checkRateLimit: () => ({ allowed: true }),
  RATE_LIMITS: { write: { limit: 20, windowMs: 60000 } },
}))
beforeEach(() => {
  vi.resetAllMocks()
  m.budget.mockResolvedValue({ allowed: true })
  m.reserve.mockResolvedValue({ id: "usage-a" })
  m.generate.mockResolvedValue({ data: { answer: "Answer" }, tokens: 123 })
})
describe("metered bot AI", () => {
  it("does not contact the provider after quota exhaustion", async () => {
    m.reserve.mockResolvedValue(null)
    expect(await answerBotQuestion("a", "Question")).toContain(
      "daily AI chat limit"
    )
    expect(m.generate).not.toHaveBeenCalled()
  })
  it("honors the global token budget", async () => {
    m.budget.mockResolvedValue({ allowed: false })
    await answerBotQuestion("a", "Question")
    expect(m.reserve).not.toHaveBeenCalled()
    expect(m.generate).not.toHaveBeenCalled()
  })
  it("reserves the shared chat allowance and records token spend", async () => {
    expect(await answerBotQuestion("a", "Question")).toBe("Answer")
    expect(m.reserve).toHaveBeenCalledWith("a", "chat", 0)
    expect(m.record).toHaveBeenCalledWith("usage-a", 123)
  })
  it("releases the allowance on provider failure", async () => {
    m.generate.mockRejectedValue(new Error("Provider failed"))
    await answerBotQuestion("a", "Question")
    expect(m.release).toHaveBeenCalledWith("usage-a")
  })
})
