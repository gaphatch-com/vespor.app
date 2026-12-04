type Request = (path: string, method: string, body: unknown) => Promise<unknown>

export const CONFIRM_WORD = "DELETE"

export async function deleteAccount(request: Request) {
  await request("user/me", "DELETE", { confirm: CONFIRM_WORD })
}

export function deleteFailure(error: unknown) {
  const message = error instanceof Error ? error.message : ""
  if (message === "storage_cleanup_failed")
    return "We couldn't remove your files, so nothing was deleted. Try again."
  if (message === "identity_delete_failed")
    return "Your data was deleted, but your sign-in wasn't removed. Try again to finish."
  return message || "Couldn't confirm the deletion. Try again."
}
