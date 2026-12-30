import { afterEach, describe, expect, it, vi } from "vitest"
import { blockedInBeta } from "./beta-scope"

afterEach(() => vi.unstubAllEnvs())

describe("web beta scope", () => {
  it("blocks AI routes and uploads by default", () => {
    vi.stubEnv("NEXT_PUBLIC_FILES_AND_AI", "")
    expect(blockedInBeta("/api/ai/chat", "POST")).toBe(true)
    expect(blockedInBeta("/api/ai/usage", "GET")).toBe(true)
    expect(blockedInBeta("/api/files", "POST")).toBe(true)
    expect(blockedInBeta("/api/community", "POST")).toBe(true)
    expect(blockedInBeta("/api/pyq/papers", "POST")).toBe(true)
    expect(blockedInBeta("/api/pyq/generate", "POST")).toBe(true)
  })

  it("leaves reading, deleting and other features alone", () => {
    vi.stubEnv("NEXT_PUBLIC_FILES_AND_AI", "")
    expect(blockedInBeta("/api/files", "GET")).toBe(false)
    expect(blockedInBeta("/api/files/abc", "DELETE")).toBe(false)
    expect(blockedInBeta("/api/notes", "POST")).toBe(false)
    expect(blockedInBeta("/api/airport", "GET")).toBe(false)
  })

  it("can be switched back on", () => {
    vi.stubEnv("NEXT_PUBLIC_FILES_AND_AI", "true")
    expect(blockedInBeta("/api/ai/chat", "POST")).toBe(false)
    expect(blockedInBeta("/api/files", "POST")).toBe(false)
  })
})
