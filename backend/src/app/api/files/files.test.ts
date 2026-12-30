import { beforeEach, describe, expect, it, vi } from "vitest"
import { GET, POST } from "./route"
import { DELETE } from "./[id]/route"
import { GET as DOWNLOAD } from "./[id]/download/route"
const m = vi.hoisted(() => ({
  lock: vi.fn(),
  user: vi.fn(),
  aggregate: vi.fn(),
  create: vi.fn(),
  removeRow: vi.fn(),
  upload: vi.fn(),
  removeObject: vi.fn(),
  find: vi.fn(),
  findMany: vi.fn(),
  finalize: vi.fn(),
  sign: vi.fn(),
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
    read: { limit: 20, windowMs: 60000 },
    sync: { limit: 20, windowMs: 60000 },
  },
}))
vi.mock("@/lib/integrations/supabase-server", () => ({
  createServerSupabaseClient: () => ({
    storage: {
      from: () => ({
        upload: m.upload,
        remove: m.removeObject,
        createSignedUrl: m.sign,
      }),
    },
  }),
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    storageFile: {
      deleteMany: m.removeRow,
      findFirst: m.find,
      findMany: m.findMany,
      update: m.finalize,
      aggregate: m.aggregate,
    },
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
  m.findMany.mockResolvedValue([])
  m.finalize.mockImplementation(async ({ data }) => ({
    id: "file-a",
    size: BigInt(5),
    bucketPath: data.bucketPath,
  }))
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
  it("retains an interrupted upload until stale storage cleanup succeeds", async () => {
    m.upload.mockRejectedValueOnce(new Error("connection interrupted"))
    expect((await upload()).status).toBe(500)
    expect(m.finalize).not.toHaveBeenCalled()
    expect(m.removeRow).not.toHaveBeenCalled()

    const pendingPath = m.create.mock.calls[0][0].data.bucketPath
    m.findMany.mockResolvedValueOnce([
      { id: "file-a", bucketPath: pendingPath },
    ])
    expect((await upload()).status).toBe(201)
    expect(m.findMany.mock.calls[1][0].where).toMatchObject({
      userId: "a",
      bucketPath: { startsWith: "pending-upload:" },
      createdAt: { lt: expect.any(Date) },
    })
    expect(m.removeObject).toHaveBeenCalledWith([m.upload.mock.calls[0][0]])
    expect(m.removeRow).toHaveBeenCalledWith({
      where: {
        userId: "a",
        id: { in: ["file-a"] },
        bucketPath: { startsWith: "pending-upload:" },
      },
    })
    expect(m.removeObject.mock.invocationCallOrder[0]).toBeLessThan(
      m.removeRow.mock.invocationCallOrder[0]
    )
    expect(m.removeRow.mock.invocationCallOrder[0]).toBeLessThan(
      m.aggregate.mock.invocationCallOrder[1]
    )
  })
  it("keeps stale reservations when storage cleanup cannot be confirmed", async () => {
    m.findMany.mockResolvedValueOnce([
      { id: "stale", bucketPath: "pending-upload:a/stale" },
    ])
    m.removeObject.mockResolvedValueOnce({ error: { message: "unavailable" } })
    m.aggregate.mockResolvedValueOnce({ _sum: { size: BigInt(1073741824) } })
    expect((await upload()).status).toBe(413)
    expect(m.removeRow).not.toHaveBeenCalled()
    expect(m.upload).not.toHaveBeenCalled()
  })
  it("hides an active reservation and refuses deletion until publishing", async () => {
    let allowUpload!: () => void
    let uploadStarted!: () => void
    const started = new Promise<void>((resolve) => {
      uploadStarted = resolve
    })
    m.upload.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          allowUpload = () => resolve({ error: null })
          uploadStarted()
        })
    )
    const pending = upload()
    await started

    const filter = { bucketPath: { not: { startsWith: "pending-upload:" } } }
    const args = { params: Promise.resolve({ id: "file-a" }) }
    const request = new Request("http://localhost")
    m.find.mockImplementation(async ({ where }) =>
      where.bucketPath?.not?.startsWith === "pending-upload:"
        ? null
        : { id: "file-a", bucketPath: "a/file" }
    )

    expect((await (await GET()).json()).files).toEqual([])
    expect(m.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { userId: "a", ...filter },
      })
    )
    expect((await DOWNLOAD(request, args)).status).toBe(404)
    expect((await DELETE(request, args)).status).toBe(404)
    expect(m.sign).not.toHaveBeenCalled()
    expect(m.removeObject).not.toHaveBeenCalled()
    expect(m.removeRow).not.toHaveBeenCalled()
    expect(m.finalize).not.toHaveBeenCalled()

    allowUpload()
    expect((await pending).status).toBe(201)
    expect(m.finalize).toHaveBeenCalledWith({
      where: {
        id: "file-a",
        userId: "a",
        bucketPath: m.create.mock.calls[0][0].data.bucketPath,
      },
      data: { bucketPath: m.upload.mock.calls[0][0] },
    })
    m.find.mockResolvedValueOnce({
      id: "file-a",
      bucketPath: m.upload.mock.calls[0][0],
    })
    expect((await DELETE(request, args)).status).toBe(200)
    expect(m.removeObject).toHaveBeenCalledWith([m.upload.mock.calls[0][0]])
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
