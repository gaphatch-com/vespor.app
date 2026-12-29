import { z } from "zod"

// Everything needed to delete an account from the storage side. The route
// handler calls removeUserObjects, deletes the database row (which cascades
// every user-owned table), then removes the Clerk identity.

export const DeleteBody = z.object({ confirm: z.literal("DELETE") }).strict()

export const STORAGE_BUCKET = "scholr-files"

/** Every prefix the API writes a user's objects under (see files, community,
 *  pyq/papers, ai/transcribe and ai/ocr routes). */
export function storagePrefixes(userId: string): string[] {
  return [
    userId,
    `community/${userId}`,
    `pyq/${userId}`,
    `lectures/${userId}`,
    `ocr/${userId}`,
  ]
}

export interface ObjectStorage {
  list(
    prefix: string,
    opts: { limit: number; offset: number }
  ): Promise<{ name: string }[]>
  remove(paths: string[]): Promise<void>
}

/**
 * Delete every object the user owns. Lists from offset 0 each time (removing
 * shifts the listing), and fails loudly if a removal makes no progress rather
 * than looping forever.
 */
export async function removeUserObjects(
  storage: ObjectStorage,
  userId: string,
  pageSize = 100
): Promise<number> {
  let removed = 0
  for (const prefix of storagePrefixes(userId)) {
    let previous = ""
    for (;;) {
      const page = await storage.list(prefix, { limit: pageSize, offset: 0 })
      if (page.length === 0) break

      const signature = page.map((o) => o.name).join("|")
      if (signature === previous) {
        throw new Error(`Storage removal made no progress under "${prefix}"`)
      }
      previous = signature

      await storage.remove(page.map((o) => `${prefix}/${o.name}`))
      removed += page.length
    }
  }
  return removed
}
