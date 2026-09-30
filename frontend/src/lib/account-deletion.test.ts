import { describe, expect, it } from "vitest"
import {
  DeleteBody,
  removeUserObjects,
  storagePrefixes,
  type ObjectStorage,
} from "@/lib/account-deletion"

describe("DeleteBody", () => {
  it("requires the exact confirmation and nothing else", () => {
    expect(DeleteBody.safeParse({ confirm: "DELETE" }).success).toBe(true)
    expect(DeleteBody.safeParse({ confirm: "delete" }).success).toBe(false)
    expect(DeleteBody.safeParse({}).success).toBe(false)
    expect(
      DeleteBody.safeParse({ confirm: "DELETE", userId: "x" }).success
    ).toBe(false)
  })
})

describe("storagePrefixes", () => {
  it("covers every place the API writes per-user objects", () => {
    expect(storagePrefixes("u1")).toEqual([
      "u1",
      "community/u1",
      "pyq/u1",
      "lectures/u1",
      "ocr/u1",
    ])
  })
})

function fakeStorage(files: string[]) {
  const store = new Set(files)
  const removed: string[][] = []
  const storage: ObjectStorage = {
    async list(prefix, { limit, offset }) {
      const names = Array.from(store)
        .filter((p) => p.startsWith(`${prefix}/`))
        .map((p) => p.slice(prefix.length + 1))
        .sort()
      return names.slice(offset, offset + limit).map((name) => ({ name }))
    },
    async remove(paths) {
      removed.push(paths)
      for (const p of paths) store.delete(p)
    },
  }
  return { storage, store, removed }
}

describe("removeUserObjects", () => {
  it("removes objects under every prefix and reports the count", async () => {
    const { storage, store } = fakeStorage([
      "u1/1-a.pdf",
      "u1/2-b.png",
      "ocr/u1/3-c.jpg",
      "pyq/u1/4-d.pdf",
      "u2/9-other.pdf",
    ])
    const count = await removeUserObjects(storage, "u1")
    expect(count).toBe(4)
    expect(Array.from(store)).toEqual(["u2/9-other.pdf"])
  })

  it("pages through more objects than one page holds, in batches", async () => {
    const files = Array.from(
      { length: 250 },
      (_, i) => `u1/${String(i).padStart(3, "0")}-f`
    )
    const { storage, store, removed } = fakeStorage(files)
    const count = await removeUserObjects(storage, "u1", 100)
    expect(count).toBe(250)
    expect(store.size).toBe(0)
    expect(removed.every((batch) => batch.length <= 100)).toBe(true)
  })

  it("never touches another user's prefix", async () => {
    const { storage, store } = fakeStorage(["u1x/1-a", "u10/2-b", "u1/3-c"])
    await removeUserObjects(storage, "u1")
    expect(Array.from(store).sort()).toEqual(["u10/2-b", "u1x/1-a"])
  })

  it("throws instead of looping forever when removal makes no progress", async () => {
    const storage: ObjectStorage = {
      async list() {
        return [{ name: "stuck" }]
      },
      async remove() {
        /* silently does nothing */
      },
    }
    await expect(removeUserObjects(storage, "u1")).rejects.toThrow(
      /no progress/i
    )
  })
})
