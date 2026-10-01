import { describe, expect, it } from "vitest"
import { bunkDemo } from "@/features/marketing/bunk-demo"

describe("home page bunk demo", () => {
  it("uses the server's numbers and words", () => {
    const r = bunkDemo({ held: 27, attended: 23, required: 75 })
    expect(r.percentage).toBe(85.19)
    expect(r.state).toBe("safe")
    expect(r.sentence).toBe("3 classes to spare")
  })

  it("matches the mockup's what-if projection", () => {
    const r = bunkDemo({ held: 29, attended: 23, required: 75 })
    expect(r.percentage).toBe(79.31)
    expect(r.state).toBe("caution")
  })

  it("tells a student below the line how to recover", () => {
    const r = bunkDemo({ held: 20, attended: 12, required: 75 })
    expect(r.state).toBe("critical")
    expect(r.sentence).toBe("Below requirement — attend 12 in a row to recover")
  })

  it("clamps impossible input instead of showing nonsense", () => {
    const r = bunkDemo({ held: 10, attended: 14, required: 75 })
    expect(r.attended).toBe(10)
    expect(bunkDemo({ held: -3, attended: -1, required: 140 }).percentage).toBeNull()
  })
})

describe("skip simulator", () => {
  it("adds a class and remembers whether it was attended", async () => {
    const { simulate } = await import("@/features/marketing/bunk-demo")
    const start = { held: 27, attended: 23, history: [] as boolean[] }
    const skipped = simulate(start, "skip")
    expect(skipped).toEqual({ held: 28, attended: 23, history: [false] })
    const attended = simulate(skipped, "attend")
    expect(attended).toEqual({ held: 29, attended: 24, history: [false, true] })
  })

  it("keeps only the last 12 simulated classes", async () => {
    const { simulate } = await import("@/features/marketing/bunk-demo")
    let s = { held: 0, attended: 0, history: [] as boolean[] }
    for (let i = 0; i < 15; i++) s = simulate(s, i % 2 ? "attend" : "skip")
    expect(s.history).toHaveLength(12)
    expect(s.held).toBe(15)
  })
})
