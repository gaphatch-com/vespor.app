import { beforeEach, describe, expect, it, vi } from "vitest"
import { POST as requestFriend } from "./friends/request/route"
import { POST as shareNote } from "./notes/[id]/share/route"
import { POST as joinGroup } from "./study-groups/[id]/join/route"

const mocks = vi.hoisted(() => ({
  findUser: vi.fn(),
  findFriendship: vi.fn(),
  createFriendship: vi.fn(),
  updateFriendship: vi.fn(),
  createShare: vi.fn(),
  transaction: vi.fn(),
}))

vi.mock("@/lib/auth/api-auth", () => ({
  serviceConfigured: () => true,
  getOrCreateCurrentUser: async () => ({ id: "student-a", email: "a@x.edu" }),
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.findUser },
    friendship: {
      findUnique: mocks.findFriendship,
      create: mocks.createFriendship,
      update: mocks.updateFriendship,
    },
    note: { findFirst: async () => ({ id: "note-a" }) },
    noteShare: { create: mocks.createShare },
    studyGroup: { findUnique: async () => ({ id: "group-a" }), update: vi.fn() },
    groupMember: { create: vi.fn() },
    $transaction: mocks.transaction,
  },
}))
vi.mock("@/lib/auth/rate-limit", () => ({
  checkRateLimit: () => ({ allowed: true }),
  rateLimitResponse: vi.fn(),
  RATE_LIMITS: { write: { limit: 20, windowMs: 60000 } },
}))

const duplicate = Object.assign(new Error("duplicate"), { code: "P2002" })
const params = () => ({ params: Promise.resolve({ id: "note-a" }) })
const request = (body: unknown) =>
  new Request("http://localhost/api", {
    method: "POST",
    body: JSON.stringify(body),
  })
const observe = async (res: Response) => [res.status, await res.json()]
const uniform = [202, { ok: true }]

beforeEach(() => {
  vi.resetAllMocks()
  mocks.findUser.mockResolvedValue({ id: "student-b" })
  mocks.findFriendship.mockResolvedValue(null)
  mocks.createFriendship.mockResolvedValue({ id: "f1" })
  mocks.createShare.mockResolvedValue({ id: "s1" })
})

describe("friend request does not reveal whether an email has an account", () => {
  const send = async () =>
    observe(await requestFriend(request({ email: "b@x.edu" })))

  it("answers the same for unknown, new and duplicate", async () => {
    expect(await send()).toEqual(uniform)
    mocks.createFriendship.mockRejectedValue(duplicate)
    expect(await send()).toEqual(uniform)
    mocks.findUser.mockResolvedValue(null)
    expect(await send()).toEqual(uniform)
  })

  it("accepts a reverse request with the same answer", async () => {
    mocks.findFriendship.mockResolvedValue({ id: "f2", status: "PENDING" })
    expect(await send()).toEqual(uniform)
    expect(mocks.updateFriendship).toHaveBeenCalledWith({
      where: { id: "f2" },
      data: { status: "ACCEPTED" },
    })
  })

  it("does not hide unrelated database errors", async () => {
    mocks.createFriendship.mockRejectedValue(new Error("db down"))
    await expect(send()).rejects.toThrow("db down")
  })
})

describe("note sharing by email does not reveal whether it has an account", () => {
  const send = async () =>
    observe(
      await shareNote(request({ recipientEmail: "b@x.edu" }), params())
    )

  it("answers the same for unknown, new and duplicate", async () => {
    expect(await send()).toEqual(uniform)
    mocks.createShare.mockRejectedValue(duplicate)
    expect(await send()).toEqual(uniform)
    mocks.findUser.mockResolvedValue(null)
    expect(await send()).toEqual(uniform)
  })

  it("does not hide unrelated database errors", async () => {
    mocks.createShare.mockRejectedValue(new Error("db down"))
    await expect(send()).rejects.toThrow("db down")
  })
})

describe("joining a study group", () => {
  const join = () => joinGroup(request({}), params())

  it("treats an existing membership as success", async () => {
    mocks.transaction.mockRejectedValue(duplicate)
    expect((await join()).status).toBe(200)
  })

  it("does not report success when the write fails", async () => {
    mocks.transaction.mockRejectedValue(new Error("db down"))
    await expect(join()).rejects.toThrow("db down")
  })
})
