import { describe, expect, it, vi } from "vitest"
import {
  IN_FLIGHT_STALE_MS,
  isValidKey,
  runIdempotent,
  type IdempotencyStore,
  type StoredKey,
} from "@/lib/idempotency/core"

function memoryStore() {
  const rows = new Map<string, StoredKey>()
  const k = (u: string, key: string) => `${u}|${key}`
  const store: IdempotencyStore = {
    async insert(userId, key, route, now) {
      if (rows.has(k(userId, key))) return false
      rows.set(k(userId, key), {
        route,
        responseStatus: 0,
        responseBody: {},
        createdAt: now,
      })
      return true
    },
    async find(userId, key) {
      return rows.get(k(userId, key)) ?? null
    },
    async complete(userId, key, status, body) {
      const r = rows.get(k(userId, key))
      if (r)
        rows.set(k(userId, key), {
          ...r,
          responseStatus: status,
          responseBody: body,
        })
    },
    async remove(userId, key) {
      rows.delete(k(userId, key))
    },
  }
  return { store, rows, k }
}

const ctx = (now = new Date("2026-09-30T10:00:00Z"), over = {}) => ({
  userId: "u1",
  key: "key-12345678",
  route: "tasks:create",
  now,
  ...over,
})

describe("isValidKey", () => {
  it("accepts uuid-like keys and rejects bad ones", () => {
    expect(isValidKey("b3f1c1d2-8a4e-4f3a-9c1d-2e5f6a7b8c9d")).toBe(true)
    expect(isValidKey("abcd1234")).toBe(true)
    expect(isValidKey("short")).toBe(false)
    expect(isValidKey("has space in it")).toBe(false)
    expect(isValidKey("a".repeat(129))).toBe(false)
    expect(isValidKey("")).toBe(false)
  })
})

describe("runIdempotent", () => {
  it("runs the handler once and replays the stored response", async () => {
    const { store } = memoryStore()
    const handler = vi.fn(async () => ({ status: 201, body: { id: "t1" } }))
    const first = await runIdempotent(store, ctx(), handler)
    const second = await runIdempotent(store, ctx(), handler)
    expect(first).toEqual({ replayed: false, status: 201, body: { id: "t1" } })
    expect(second).toEqual({ replayed: true, status: 201, body: { id: "t1" } })
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it("does not store failures, so a retry runs the handler again", async () => {
    const { store } = memoryStore()
    const handler = vi
      .fn<() => Promise<{ status: number; body: unknown }>>()
      .mockResolvedValueOnce({ status: 500, body: { error: "boom" } })
      .mockResolvedValueOnce({ status: 201, body: { id: "t2" } })
    await runIdempotent(store, ctx(), handler)
    const retry = await runIdempotent(store, ctx(), handler)
    expect(retry).toEqual({ replayed: false, status: 201, body: { id: "t2" } })
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it("releases the key and rethrows when the handler throws", async () => {
    const { store, rows, k } = memoryStore()
    const handler = vi.fn(async () => {
      throw new Error("db down")
    })
    await expect(runIdempotent(store, ctx(), handler)).rejects.toThrow(
      "db down"
    )
    expect(rows.has(k("u1", "key-12345678"))).toBe(false)
  })

  it("reports in_progress while another request holds the key", async () => {
    const { store } = memoryStore()
    const now = new Date("2026-09-30T10:00:00Z")
    await store.insert("u1", "key-12345678", "tasks:create", now)
    const handler = vi.fn(async () => ({ status: 201, body: {} }))
    const out = await runIdempotent(
      store,
      ctx(new Date(now.getTime() + 5_000)),
      handler
    )
    expect(out).toEqual({ conflict: "in_progress" })
    expect(handler).not.toHaveBeenCalled()
  })

  it("reclaims an abandoned in-flight key after the stale window", async () => {
    const { store } = memoryStore()
    const t0 = new Date("2026-09-30T10:00:00Z")
    await store.insert("u1", "key-12345678", "tasks:create", t0)
    const handler = vi.fn(async () => ({ status: 201, body: { id: "t3" } }))
    const out = await runIdempotent(
      store,
      ctx(new Date(t0.getTime() + IN_FLIGHT_STALE_MS + 1)),
      handler
    )
    expect(out).toEqual({ replayed: false, status: 201, body: { id: "t3" } })
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it("refuses the same key on a different route", async () => {
    const { store } = memoryStore()
    await runIdempotent(store, ctx(), async () => ({
      status: 201,
      body: { id: "t1" },
    }))
    const other = await runIdempotent(
      store,
      ctx(new Date("2026-09-30T10:00:01Z"), { route: "notes:create" }),
      async () => ({ status: 201, body: {} })
    )
    expect(other).toEqual({ conflict: "route_mismatch" })
  })

  it("scopes keys per user", async () => {
    const { store } = memoryStore()
    const handler = vi.fn(async () => ({ status: 201, body: {} }))
    await runIdempotent(store, ctx(), handler)
    await runIdempotent(
      store,
      ctx(new Date("2026-09-30T10:00:01Z"), { userId: "u2" }),
      handler
    )
    expect(handler).toHaveBeenCalledTimes(2)
  })
})
