import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/rate-limit"

type Params = { params: { id: string } }

// GET /api/shared-notes/[id] — read-only detail view of a note shared with
// the current user (directly, or via a study group they belong to).
export async function GET(_req: Request, { params }: Params) {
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

  const myGroupIds = (
    await prisma.groupMember.findMany({
      where: { userId },
      select: { groupId: true },
    })
  ).map((m) => m.groupId)

  const share = await prisma.noteShare.findFirst({
    where: {
      noteId: params.id,
      OR: [
        { recipientId: userId },
        ...(myGroupIds.length > 0 ? [{ groupId: { in: myGroupIds } }] : []),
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
