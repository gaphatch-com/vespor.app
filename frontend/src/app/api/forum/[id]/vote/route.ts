import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/rate-limit"

type Params = { params: { id: string } }

// .strict() rejects any field not listed here.
const VoteBody = z
  .object({
    direction: z.enum(["up", "down"]),
  })
  .strict()

// POST /api/forum/[id]/vote — up/down a post's score.
// Deliberately blunt: there is no per-user vote ledger in the schema, so this
// increments/decrements `votes` directly rather than toggling a stored vote.
// A user can currently vote the same post repeatedly — acceptable for a v2
// scaffold, but worth a VoteRecord model before this ships for real.
export async function POST(req: Request, { params }: Params) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:forum:vote`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = VoteBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const post = await prisma.forumPost.update({
    where: { id: params.id },
    data: { votes: { increment: parsed.data.direction === "up" ? 1 : -1 } },
  }).catch(() => null)

  if (!post) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ votes: post.votes })
}
