import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// GET /api/shared-notes/[id] — read-only detail view of a note shared with
// the current user (directly, or via a study group they belong to).
export async function GET(_req: Request, { params: routeParams }: Params) {
  const params = await routeParams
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

  // Same membership-time gate as the list route: a group share only reaches you
  // if it happened while you were already a member. Group joins are open, so
  // without this, joining any group by id retroactively unlocks every note ever
  // shared into it — this is the route that would have served the note body.
  const myMemberships = await prisma.groupMember.findMany({
    where: { userId },
    select: { groupId: true, joinedAt: true },
  })

  const share = await prisma.noteShare.findFirst({
    where: {
      noteId: params.id,
      OR: [
        { recipientId: userId },
        ...myMemberships.map((m) => ({
          groupId: m.groupId,
          createdAt: { gte: m.joinedAt },
        })),
      ],
    },
    select: { id: true },
  })
  if (!share) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const note = await prisma.note.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      title: true,
      content: true,
      tags: true,
      updatedAt: true,
      user: { select: { name: true } },
    },
  })
  if (!note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  return NextResponse.json({
    id: note.id,
    title: note.title,
    content: note.content,
    tags: note.tags,
    updatedAt: note.updatedAt,
    ownerName: note.user?.name ?? "A classmate",
  })
}
