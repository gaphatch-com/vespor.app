import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// Members-only, poll-based chat — no websockets. The client refetches this on
// an interval (see use-study-groups.ts); simplest thing that works for a
// small class-sized group and matches other lightweight polling in this app
// (e.g. the landing waitlist counter).
async function requireMember(groupId: string, userId: string) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
    select: { id: true },
  })
  return Boolean(membership)
}

// GET /api/study-groups/[id]/messages — last 100 messages, oldest first.
export async function GET(_req: Request, { params: routeParams }: Params) {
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
    `${user.id}:group-messages:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  if (!(await requireMember(params.id, user.id))) {
    return NextResponse.json({ error: "Not a member" }, { status: 403 })
  }

  const messages = await prisma.groupMessage.findMany({
    where: { groupId: params.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { author: { select: { name: true } } },
  })

  return NextResponse.json(
    messages
      .map((m) => ({
        id: m.id,
        body: m.body,
        createdAt: m.createdAt,
        author: m.author?.name ?? "A student",
        mine: m.authorId === user.id,
      }))
      .reverse()
  )
}

// .strict() rejects any field not listed here.
const MessageBody = z
  .object({
    body: z.string().trim().min(1).max(2000),
  })
  .strict()

// POST /api/study-groups/[id]/messages — post a chat message.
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
    `${user.id}:group-messages:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  if (!(await requireMember(params.id, user.id))) {
    return NextResponse.json({ error: "Not a member" }, { status: 403 })
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = MessageBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const message = await prisma.groupMessage.create({
    data: {
      groupId: params.id,
      authorId: user.id,
      body: parsed.data.body,
    },
  })
  return NextResponse.json(message, { status: 201 })
}
