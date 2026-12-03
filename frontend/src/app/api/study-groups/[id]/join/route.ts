import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isUniqueViolation } from "@/lib/prisma-errors"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// POST /api/study-groups/[id]/join
export async function POST(_req: Request, { params: routeParams }: Params) {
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

  const group = await prisma.studyGroup.findUnique({
    where: { id: params.id },
    select: { id: true },
  })
  if (!group) {
    return NextResponse.json({ error: "Group not found" }, { status: 404 })
  }

  try {
    await prisma.$transaction([
      prisma.groupMember.create({
        data: { groupId: params.id, userId: user.id, role: "MEMBER" },
      }),
      prisma.studyGroup.update({
        where: { id: params.id },
        data: { memberCount: { increment: 1 } },
      }),
    ])
  } catch (err) {
    // Unique constraint on [groupId, userId] — already a member, treat as success.
    if (!isUniqueViolation(err)) throw err
  }

  return NextResponse.json({ ok: true })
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
