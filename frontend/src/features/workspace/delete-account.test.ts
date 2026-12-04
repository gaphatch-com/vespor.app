import { describe, expect, it, vi } from "vitest"
import { DeleteBody } from "@/lib/account-deletion"
import { deleteAccount, deleteFailure } from "./delete-account"

describe("deleteAccount", () => {
  it("sends the confirmation the API requires", async () => {
    const request = vi.fn().mockResolvedValue({ ok: true })
    await deleteAccount(request)
    expect(request).toHaveBeenCalledWith("user/me", "DELETE", {
      confirm: "DELETE",
    })
    expect(DeleteBody.safeParse(request.mock.calls[0][2]).success).toBe(true)
  })

  it("passes a failure on to the caller", async () => {
    const request = vi.fn().mockRejectedValue(new Error("boom"))
    await expect(deleteAccount(request)).rejects.toThrow("boom")
  })
})

describe("deleteFailure", () => {
  it("says nothing was deleted when file cleanup fails", () => {
    expect(deleteFailure(new Error("storage_cleanup_failed"))).toMatch(
      /nothing was deleted/i
    )
  })

  it("says the data is gone when only the sign-in remains", () => {
    expect(deleteFailure(new Error("identity_delete_failed"))).toMatch(
      /data was deleted/i
    )
  })

  it("keeps any other message", () => {
    expect(deleteFailure(new Error("Too many requests."))).toBe(
      "Too many requests."
    )
  })
})
