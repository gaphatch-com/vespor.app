import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/rate-limit"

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

  const myGroupIds = (
    await prisma.groupMember.findMany({
      where: { userId },
      select: { groupId: true },
    })
  ).map((m) => m.groupId)

  const shares = await prisma.noteShare.findMany({
    where: {
      OR: [
        { recipientId: userId },
        ...(myGroupIds.length > 0 ? [{ groupId: { in: myGroupIds } }] : []),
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
