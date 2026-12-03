import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// POST /api/study-groups/[id]/join
// Closed: any signed-in user with a group ID could join and read its chat. No
// client screen uses this yet; reopen it together with invites or approval.
export async function POST() {
  return NextResponse.json(
    { error: "Joining study groups is not open yet" },
    { status: 403 }
  )
}

// DELETE /api/study-groups/[id]/join — leave a group. Owners must delete the
// group instead (DELETE /api/study-groups/[id]) rather than leave it ownerless.
export async function DELETE(_req: Request, { params: routeParams }: Params) {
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
    `${user.id}:study-groups:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId: params.id, userId: user.id } },
  })
  if (!membership) {
    return NextResponse.json({ error: "Not a member" }, { status: 404 })
  }
  if (membership.role === "OWNER") {
    return NextResponse.json(
      { error: "Owners must delete the group instead of leaving it." },
      { status: 400 }
    )
  }

  await prisma.$transaction([
    prisma.groupMember.delete({ where: { id: membership.id } }),
    prisma.studyGroup.update({
      where: { id: params.id },
      data: { memberCount: { decrement: 1 } },
    }),
  ])

  return NextResponse.json({ ok: true })
}
