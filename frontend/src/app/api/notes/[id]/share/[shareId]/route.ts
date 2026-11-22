import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string; shareId: string }> }

// DELETE /api/notes/[id]/share/[shareId] — revoke a share (owner only).
export async function DELETE(_req: Request, { params: routeParams }: Params) {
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
    `${userId}:note-shares:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Ownership is enforced through the parent note, not the share row itself —
  // a share has no userId of its own, so we scope the delete by joining back
  // to the note the caller must own.
  const note = await prisma.note.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const { count } = await prisma.noteShare.deleteMany({
    where: { id: params.shareId, noteId: params.id },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
