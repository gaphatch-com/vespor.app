import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/study-groups?subjectId=&universityId= — browse groups. Defaults to
// the caller's own university, same convention as /api/community and /api/forum.
export async function GET(req: Request) {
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
    `${user.id}:study-groups:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const url = new URL(req.url)
  const subjectId = url.searchParams.get("subjectId")?.slice(0, 100) || undefined

  // The campus is the caller's own, never a query parameter. Honouring a
  // client-supplied `universityId` turned this into an enumeration endpoint:
  // /api/universities is public, so anyone could walk every campus and list its
  // groups. Group joins are self-service, which made that list actionable.
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { universityId: true },
  })
  const universityId = profile?.universityId ?? undefined

  const groups = await prisma.studyGroup.findMany({
    where: {
      ...(subjectId ? { subjectId } : {}),
      ...(universityId ? { universityId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      subject: { select: { name: true } },
      members: { where: { userId: user.id }, select: { role: true } },
    },
  })

  return NextResponse.json(
    groups.map((g) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      memberCount: g.memberCount,
      subject: g.subject?.name ?? null,
      createdAt: g.createdAt,
      isMember: g.members.length > 0,
      myRole: g.members[0]?.role ?? null,
    }))
  )
}

// .strict() rejects any field not listed here.
const GroupBody = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(1000).optional(),
    subjectId: z.string().trim().max(100).optional(),
  })
  .strict()

// POST /api/study-groups — create a group. Creator auto-joins as OWNER.
export async function POST(req: Request) {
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

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = GroupBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId: user.id },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { universityId: true },
  })

  const group = await prisma.studyGroup.create({
    data: {
      creatorId: user.id,
      name: body.name,
      description: body.description || null,
      subjectId: body.subjectId || null,
      universityId: profile?.universityId ?? null,
      members: {
        create: { userId: user.id, role: "OWNER" },
      },
    },
  })
  return NextResponse.json(group, { status: 201 })
}
