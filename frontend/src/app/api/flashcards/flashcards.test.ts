import { beforeEach, describe, expect, it, vi } from "vitest"
import { POST } from "./route"

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  subject: vi.fn(),
  create: vi.fn(),
}))

vi.mock("@/lib/auth/api-auth", () => ({
  serviceConfigured: () => true,
  getCurrentUserId: mocks.user,
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    subject: { findFirst: mocks.subject },
    flashcardDeck: { create: mocks.create },
  },
}))

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/flashcards", {
      method: "POST",
      body: JSON.stringify(body),
    })
  )
}
const cards = [{ front: "BST search?", back: "O(log n)" }]

beforeEach(() => {
  vi.resetAllMocks()
  mocks.user.mockResolvedValue("student-a")
  mocks.create.mockResolvedValue({ id: "deck-a" })
})

describe("POST /api/flashcards", () => {
  it("saves a handwritten deck for the caller", async () => {
    const res = await post({ title: "Trees", cards })
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ deckId: "deck-a" })
    expect(mocks.create.mock.calls[0][0].data).toMatchObject({
      userId: "student-a",
      cardCount: 1,
    })
  })

  it("rejects another student's subject", async () => {
    mocks.subject.mockResolvedValue(null)
    const res = await post({ title: "Trees", cards, subjectId: "theirs" })
    expect(res.status).toBe(404)
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it("rejects empty decks, blank cards and signed-out callers", async () => {
    expect((await post({ title: "Trees", cards: [] })).status).toBe(400)
    expect(
      (await post({ title: "Trees", cards: [{ front: " ", back: "x" }] }))
        .status
    ).toBe(400)
    mocks.user.mockResolvedValue(null)
    expect((await post({ title: "Trees", cards })).status).toBe(401)
  })
})
