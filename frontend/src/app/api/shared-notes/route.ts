import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/shared-notes — notes shared with the current user, either
// directly or via a study group they belong to. Summary shape only (no
// content) — matches the list-view shape of /api/notes.
export async function GET() {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:shared-notes:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Group shares are scoped to membership *at the time of the share*.
  //
  // Joining a study group is self-service — any signed-in student can join any
  // group by id. If group access were resolved purely as "are you a member
  // now", joining a group later would retroactively hand the joiner every note
  // ever shared into it. Someone sharing revision notes with their group in
  // March did not consent to a stranger who joins in August reading them.
  //
  // Gating on `createdAt >= joinedAt` keeps the intended behaviour (notes
  // shared while you are a member reach you) and removes the retroactive read.
  const myMemberships = await prisma.groupMember.findMany({
    where: { userId },
    select: { groupId: true, joinedAt: true },
  })

  const shares = await prisma.noteShare.findMany({
    where: {
      OR: [
        { recipientId: userId },
        ...myMemberships.map((m) => ({
          groupId: m.groupId,
          createdAt: { gte: m.joinedAt },
        })),
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      note: {
        select: {
          id: true,
          title: true,
          tags: true,
          updatedAt: true,
          user: { select: { name: true } },
        },
      },
      group: { select: { name: true } },
    },
  })

  // A note can reach a user through more than one share (e.g. shared directly
  // AND via a group they're in) — de-dupe on note id, keeping the first
  // (most recent) match.
  const seen = new Set<string>()
  const rows = []
  for (const s of shares) {
    if (seen.has(s.note.id)) continue
    seen.add(s.note.id)
    rows.push({
      noteId: s.note.id,
      title: s.note.title,
      tags: s.note.tags,
      updatedAt: s.note.updatedAt,
      ownerName: s.note.user?.name ?? "A classmate",
      sharedVia: s.group ? `${s.group.name} group` : "Direct share",
    })
  }
  return NextResponse.json(rows)
}
