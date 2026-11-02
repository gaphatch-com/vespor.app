import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  findFirst: vi.fn(),
  findUnique: vi.fn(),
  updateMany: vi.fn(),
  getUser: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findFirst: mocks.findFirst,
      findUnique: mocks.findUnique,
      updateMany: mocks.updateMany,
    },
  },
}))
vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: async () => ({ users: { getUser: mocks.getUser } }),
}))
import { relinkUserByVerifiedEmail } from "./clerk-relink"

const old = {
  id: "db-student",
  clerkId: "old-clerk",
  email: "student@example.com",
}
beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
})

describe("verified-email Clerk relinking", () => {
  it("leaves a new email alone", async () => {
    mocks.findFirst.mockResolvedValue(null)
    expect(await relinkUserByVerifiedEmail("new-clerk", old.email)).toBeNull()
    expect(mocks.getUser).not.toHaveBeenCalled()
    expect(mocks.updateMany).not.toHaveBeenCalled()
  })
  it("returns an already linked user without an update", async () => {
    mocks.findFirst.mockResolvedValue(old)
    expect(await relinkUserByVerifiedEmail(old.clerkId, old.email)).toEqual(old)
    expect(mocks.getUser).not.toHaveBeenCalled()
  })
  it("refuses to transfer data from a live Clerk identity", async () => {
    mocks.findFirst.mockResolvedValue(old)
    mocks.getUser.mockResolvedValue({ id: old.clerkId })
    expect(await relinkUserByVerifiedEmail("new-clerk", old.email)).toBeNull()
    expect(mocks.updateMany).not.toHaveBeenCalled()
  })
  it.each([{ status: 500 }, new Error("network unavailable"), { status: 401 }])(
    "fails closed on lookup errors other than a clean 404: %s",
    async (error) => {
      mocks.findFirst.mockResolvedValue(old)
      mocks.getUser.mockRejectedValue(error)
      expect(await relinkUserByVerifiedEmail("new-clerk", old.email)).toBeNull()
      expect(mocks.updateMany).not.toHaveBeenCalled()
    }
  )
  it.each([1, 0])(
    "uses compare-and-swap and rereads concurrent winners (count %s)",
    async (count) => {
      const linked = { ...old, clerkId: "new-clerk" }
      mocks.findFirst.mockResolvedValue(old)
      mocks.getUser.mockRejectedValue({ status: 404 })
      mocks.updateMany.mockResolvedValue({ count })
      mocks.findUnique.mockResolvedValue(linked)
      expect(await relinkUserByVerifiedEmail("new-clerk", old.email)).toEqual(
        linked
      )
      expect(mocks.updateMany).toHaveBeenCalledWith({
        where: { id: old.id, clerkId: old.clerkId },
        data: { clerkId: "new-clerk" },
      })
      expect(mocks.findUnique).toHaveBeenCalledWith({
        where: { clerkId: "new-clerk" },
      })
    }
  )
})
