import { beforeEach, describe, expect, it, vi } from "vitest"
import { PUT } from "./[id]/route"

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  update: vi.fn(),
  find: vi.fn(),
}))

vi.mock("@/lib/auth/api-auth", () => ({
  serviceConfigured: () => true,
  getCurrentUserId: mocks.user,
}))
vi.mock("@/lib/prisma", () => ({
  prisma: { subject: { updateMany: mocks.update, findUnique: mocks.find } },
}))

function put(body: unknown) {
  return PUT(
    new Request("http://localhost/api/subjects/s1", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: "s1" }) }
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.user.mockResolvedValue("student-a")
  mocks.update.mockResolvedValue({ count: 1 })
  mocks.find.mockResolvedValue({ id: "s1" })
})

describe("PUT /api/subjects/[id]", () => {
  it("clears credits and code when they are sent as null", async () => {
    expect((await put({ creditHours: null, code: null })).status).toBe(200)
    expect(mocks.update.mock.calls[0][0]).toMatchObject({
      where: { id: "s1", userId: "student-a" },
      data: { creditHours: null, code: null },
    })
  })

  it("leaves fields that were not sent alone", async () => {
    await put({ name: "Maths" })
    const { data } = mocks.update.mock.calls[0][0]
    expect(data.name).toBe("Maths")
    expect(data.creditHours).toBeUndefined()
    expect(data.code).toBeUndefined()
    expect(data.color).toBeUndefined()
  })
})
