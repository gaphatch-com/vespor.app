import { NextResponse } from "next/server"
import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import {
  isValidKey,
  runIdempotent,
  type IdempotencyStore,
} from "@/lib/idempotency/core"

const store: IdempotencyStore = {
  async insert(userId, key, route, now) {
    try {
      await prisma.idempotencyKey.create({
        data: {
          userId,
          key,
          route,
          responseStatus: 0,
          responseBody: {},
          createdAt: now,
        },
      })
      return true
    } catch (err) {
      if ((err as { code?: string }).code === "P2002") return false
      throw err
    }
  },
  async find(userId, key) {
    const row = await prisma.idempotencyKey.findUnique({
      where: { userId_key: { userId, key } },
    })
    return row
      ? {
          route: row.route,
          responseStatus: row.responseStatus,
          responseBody: row.responseBody,
          createdAt: row.createdAt,
        }
      : null
  },
  async complete(userId, key, status, body) {
    await prisma.idempotencyKey.updateMany({
      where: { userId, key },
      data: {
        responseStatus: status,
        responseBody: body as Prisma.InputJsonValue,
      },
    })
  },
  async remove(userId, key) {
    await prisma.idempotencyKey.deleteMany({ where: { userId, key } })
  },
}

/**
 * Wrap a create handler so a retried request with the same Idempotency-Key
 * returns the first response. Without the header, or for requests that fail,
 * behavior is unchanged.
 *
 * `route` names the operation ("tasks:create"); reusing a key on a different
 * operation is rejected rather than silently replaying the wrong result.
 */
export async function withIdempotency(
  req: Request,
  userId: string,
  route: string,
  handler: () => Promise<Response>
): Promise<Response> {
  const raw = req.headers.get("Idempotency-Key")
  if (raw === null) return handler()

  const key = raw.trim()
  if (!isValidKey(key)) {
    return NextResponse.json(
      { error: "invalid_idempotency_key" },
      { status: 400 }
    )
  }

  let original: Response | undefined
  const outcome = await runIdempotent(
    store,
    { userId, key, route, now: new Date() },
    async () => {
      const res = await handler()
      original = res
      const body = await res
        .clone()
        .json()
        .catch(() => null)
      return { status: res.status, body: body ?? {} }
    }
  )

  if ("conflict" in outcome) {
    if (outcome.conflict === "route_mismatch") {
      return NextResponse.json(
        { error: "idempotency_key_reused" },
        { status: 422 }
      )
    }
    return NextResponse.json(
      { error: "request_in_progress" },
      { status: 409, headers: { "Retry-After": "1" } }
    )
  }
  if (outcome.replayed) {
    return NextResponse.json(outcome.body, {
      status: outcome.status,
      headers: { "Idempotent-Replay": "true" },
    })
  }
  return original ?? NextResponse.json(outcome.body, { status: outcome.status })
}
