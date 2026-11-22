import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { computeScore } from "@/lib/ranking"

type Params = { params: Promise<{ id: string }> }

// .strict() rejects any field not listed here.
const VoteBody = z
  .object({
    direction: z.enum(["up", "down"]),
  })
  .strict()

// POST /api/forum/[id]/vote — cast, flip, or withdraw this user's vote.
//
// This used to increment `votes` directly with no per-user record, so one
// student could vote the same post an unbounded number of times. That was
// tolerable while the counter was decoration; it is not once the board sorts
// on it. The Vote ledger's @@unique([userId, postId]) is what makes a vote
// singular, and the counter is now a cache written inside the same transaction.
//
// Voting the same direction twice withdraws the vote (a toggle), matching what
// every ranked feed does and giving the UI a way to undo a misclick.
export async function POST(req: Request, { params: routeParams }: Params) {
  const params = await routeParams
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
  const value = parsed.data.direction === "up" ? 1 : -1

  // Scope the target to the caller's university. The old route looked the post
  // up by id alone, so anyone could vote on any university's content.
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { universityId: true },
  })
  const post = await prisma.forumPost.findFirst({
    where: {
      id: params.id,
      hiddenAt: null,
      ...(profile?.universityId
        ? { universityId: profile.universityId }
        : { universityId: null }),
    },
    select: { id: true, createdAt: true },
  })
  if (!post) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.vote.findUnique({
        where: { userId_postId: { userId: user.id, postId: post.id } },
        select: { id: true, value: true },
      })

      // delta is what the cached counter must move by to match the ledger.
      let delta: number
      let myVote: number
      if (!existing) {
        await tx.vote.create({
          data: { userId: user.id, postId: post.id, value },
        })
        delta = value
        myVote = value
      } else if (existing.value === value) {
        await tx.vote.delete({ where: { id: existing.id } })
        delta = -value
        myVote = 0
      } else {
        await tx.vote.update({ where: { id: existing.id }, data: { value } })
        // Flipping crosses zero, so it is worth two.
        delta = value * 2
        myVote = value
      }

      const updated = await tx.forumPost.update({
        where: { id: post.id },
        data: { votes: { increment: delta } },
        select: { votes: true, createdAt: true },
      })
      // Recompute from the post-update count so score and votes can't disagree.
      const score = computeScore(updated.votes, updated.createdAt)
      await tx.forumPost.update({
        where: { id: post.id },
        data: { score },
      })
      return { votes: updated.votes, myVote }
    })

    return NextResponse.json(result)
  } catch {
    return NextResponse.json({ error: "Couldn't record vote" }, { status: 500 })
  }
}
