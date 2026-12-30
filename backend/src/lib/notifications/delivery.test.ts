import { describe, expect, it } from "vitest"
import { claimDelivery, releaseDelivery } from "@/lib/notifications/delivery"

function fakeDb(behaviour: "ok" | "duplicate" | "boom") {
  const rows: unknown[] = []
  return {
    rows,
    db: {
      pushDelivery: {
        create: async (args: { data: unknown }) => {
          if (behaviour === "duplicate") {
            throw Object.assign(new Error("Unique constraint failed"), {
              code: "P2002",
            })
          }
          if (behaviour === "boom") throw new Error("db offline")
          rows.push(args.data)
          return args.data
        },
      },
    },
  }
}

describe("claimDelivery", () => {
  it("returns true and records the row on first claim", async () => {
    const { db, rows } = fakeDb("ok")
    expect(await claimDelivery("u1", "class", "slot1:2026-09-30", db)).toBe(
      true
    )
    expect(rows).toEqual([
      { userId: "u1", kind: "class", refKey: "slot1:2026-09-30" },
    ])
  })

  it("returns false when the row already exists", async () => {
    const { db } = fakeDb("duplicate")
    expect(await claimDelivery("u1", "class", "slot1:2026-09-30", db)).toBe(
      false
    )
  })

  it("rethrows anything that is not a unique violation", async () => {
    const { db } = fakeDb("boom")
    await expect(
      claimDelivery("u1", "task", "t1:2026-09-30", db)
    ).rejects.toThrow("db offline")
  })
})

describe("releaseDelivery", () => {
  it("deletes exactly the claimed row", async () => {
    const calls: unknown[] = []
    const db = {
      pushDelivery: {
        deleteMany: async (args: unknown) => {
          calls.push(args)
          return { count: 1 }
        },
      },
    }
    await releaseDelivery("u1", "task", "t1:2026-09-30T05:00:00.000Z", db)
    expect(calls).toEqual([
      {
        where: {
          userId: "u1",
          kind: "task",
          refKey: "t1:2026-09-30T05:00:00.000Z",
        },
      },
    ])
  })
})
