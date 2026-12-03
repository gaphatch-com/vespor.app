import { beforeEach, describe, expect, it, vi } from "vitest"
import { POST } from "./route"
import { DELETE } from "./[id]/route"
const m = vi.hoisted(() => ({
  lock: vi.fn(),
  user: vi.fn(),
  aggregate: vi.fn(),
  create: vi.fn(),
  removeRow: vi.fn(),
  upload: vi.fn(),
  removeObject: vi.fn(),
  find: vi.fn(),
}))
vi.mock("@/lib/auth/api-auth", () => ({
  serviceConfigured: () => true,
  getCurrentUserId: async () => "a",
  getOrCreateCurrentUser: async () => ({ id: "a", plan: "FREE" }),
}))
vi.mock("@/lib/auth/rate-limit", () => ({
  checkRateLimit: () => ({ allowed: true }),
  rateLimitResponse: vi.fn(),
  RATE_LIMITS: {
    upload: { limit: 10, windowMs: 60000 },
    write: { limit: 20, windowMs: 60000 },
  },
}))
vi.mock("@/lib/integrations/supabase-server", () => ({
  createServerSupabaseClient: () => ({
    storage: { from: () => ({ upload: m.upload, remove: m.removeObject }) },
  }),
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    storageFile: { deleteMany: m.removeRow, findFirst: m.find },
    $transaction: async (run: (tx: unknown) => unknown) =>
      run({
        $queryRaw: m.lock,
        user: { findUnique: m.user },
        storageFile: { aggregate: m.aggregate, create: m.create },
      }),
  },
}))
beforeEach(() => {
  vi.resetAllMocks()
  m.user.mockResolvedValue({ plan: "FREE" })
  m.aggregate.mockResolvedValue({ _sum: { size: BigInt(0) } })
  m.create.mockResolvedValue({ id: "file-a", size: BigInt(5) })
  m.upload.mockResolvedValue({ error: null })
  m.removeRow.mockResolvedValue({ count: 1 })
  m.find.mockResolvedValue({ id: "file-a", bucketPath: "a/file" })
  m.removeObject.mockResolvedValue({ error: null })
})
function upload() {
  const body = new FormData()
  body.set("file", new File(["hello"], "notes.txt", { type: "text/plain" }))
  return POST(
    new Request("http://localhost/api/files", { method: "POST", body })
  )
}
describe("storage quota reservations and deletion", () => {
  it("locks, counts and reserves before uploading", async () => {
    expect((await upload()).status).toBe(201)
    expect(m.lock.mock.invocationCallOrder[0]).toBeLessThan(
      m.aggregate.mock.invocationCallOrder[0]
    )
    expect(m.create.mock.invocationCallOrder[0]).toBeLessThan(
      m.upload.mock.invocationCallOrder[0]
    )
    expect(m.create.mock.calls[0][0].data.userId).toBe("a")
  })
  it("does not upload when reserved bytes exhaust the quota", async () => {
    m.aggregate.mockResolvedValue({ _sum: { size: BigInt(1073741824) } })
    expect((await upload()).status).toBe(413)
    expect(m.create).not.toHaveBeenCalled()
    expect(m.upload).not.toHaveBeenCalled()
  })
  it("releases its reservation if uploading fails", async () => {
    m.upload.mockResolvedValue({ error: { message: "unavailable" } })
    expect((await upload()).status).toBe(500)
    expect(m.removeRow).toHaveBeenCalledWith({
      where: { id: "file-a", userId: "a" },
    })
  })
  it("keeps the database record when object deletion fails", async () => {
    m.removeObject.mockResolvedValue({ error: { message: "unavailable" } })
    expect(
      (
        await DELETE(new Request("http://localhost"), {
          params: Promise.resolve({ id: "file-a" }),
        })
      ).status
    ).toBe(502)
    expect(m.removeRow).not.toHaveBeenCalled()
  })
  it("deletes only the caller's record after object removal succeeds", async () => {
    expect(
      (
        await DELETE(new Request("http://localhost"), {
          params: Promise.resolve({ id: "file-a" }),
        })
      ).status
    ).toBe(200)
    expect(m.removeRow).toHaveBeenCalledWith({
      where: { id: "file-a", userId: "a" },
    })
  })
})
