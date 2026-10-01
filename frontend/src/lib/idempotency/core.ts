// Replay protection for writes the native apps queue while offline. A queued
// action carries an Idempotency-Key; if the request is retried (dropped
// connection, app killed mid-send) the server returns the first result instead
// of creating a duplicate.
//
// Pure and store-injected so the state machine can be tested without a
// database. The Prisma-backed store and the Next.js wrapper are in index.ts.

export const KEY_PATTERN = /^[A-Za-z0-9_-]{8,128}$/

/** A row still marked in flight after this long belongs to a crashed request
 *  and may be taken over. */
export const IN_FLIGHT_STALE_MS = 60_000

export function isValidKey(key: string): boolean {
  return KEY_PATTERN.test(key)
}

export type StoredKey = {
  route: string
  /** 0 while the first request is still running. */
  responseStatus: number
  responseBody: unknown
  createdAt: Date
}

export interface IdempotencyStore {
  /** Insert an in-flight row; false if (userId, key) already exists. */
  insert(userId: string, key: string, route: string, now: Date): Promise<boolean>
  find(userId: string, key: string): Promise<StoredKey | null>
  complete(
    userId: string,
    key: string,
    status: number,
    body: unknown
  ): Promise<void>
  remove(userId: string, key: string): Promise<void>
}

export type IdempotentOutcome =
  | { replayed: boolean; status: number; body: unknown }
  | { conflict: "in_progress" | "route_mismatch" }

export async function runIdempotent(
  store: IdempotencyStore,
  ctx: { userId: string; key: string; route: string; now: Date },
  handler: () => Promise<{ status: number; body: unknown }>
): Promise<IdempotentOutcome> {
  const { userId, key, route, now } = ctx

  let claimed = await store.insert(userId, key, route, now)
  if (!claimed) {
    const row = await store.find(userId, key)
    if (!row) {
      // Released between our insert and our read; try once more.
      claimed = await store.insert(userId, key, route, now)
      if (!claimed) return { conflict: "in_progress" }
    } else if (row.route !== route) {
      return { conflict: "route_mismatch" }
    } else if (row.responseStatus !== 0) {
      return {
        replayed: true,
        status: row.responseStatus,
        body: row.responseBody,
      }
    } else if (now.getTime() - row.createdAt.getTime() > IN_FLIGHT_STALE_MS) {
      await store.remove(userId, key)
      claimed = await store.insert(userId, key, route, now)
      if (!claimed) return { conflict: "in_progress" }
    } else {
      return { conflict: "in_progress" }
    }
  }

  try {
    const result = await handler()
    if (result.status >= 200 && result.status < 300) {
      await store.complete(userId, key, result.status, result.body)
    } else {
      // Only successes are worth replaying; let the client retry a failure.
      await store.remove(userId, key)
    }
    return { replayed: false, status: result.status, body: result.body }
  } catch (err) {
    await store.remove(userId, key)
    throw err
  }
}
