import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// GET /api/notes/[id]/share — list who this note is currently shared with
// (owner only).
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
    `${user.id}:note-shares:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const note = await prisma.note.findFirst({
    where: { id: params.id, userId: user.id },
    select: { id: true },
  })
  if (!note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const shares = await prisma.noteShare.findMany({
    where: { noteId: params.id },
    orderBy: { createdAt: "desc" },
    include: {
      recipient: { select: { name: true, email: true } },
      group: { select: { name: true } },
    },
  })

  return NextResponse.json(
    shares.map((s) => ({
      id: s.id,
      createdAt: s.createdAt,
      recipientName: s.recipient?.name ?? null,
      recipientEmail: s.recipient?.email ?? null,
      groupName: s.group?.name ?? null,
    }))
  )
}

// .strict() rejects any field not listed here. Exactly one of
// recipientEmail/groupId must be provided.
const ShareBody = z
  .object({
    recipientEmail: z.string().trim().email().max(300).optional(),
    groupId: z.string().trim().min(1).max(100).optional(),
  })
  .strict()
  .refine(
    (b) => Boolean(b.recipientEmail) !== Boolean(b.groupId),
    "Provide exactly one of recipientEmail or groupId"
  )

// POST /api/notes/[id]/share — share with a classmate (by email) or a study
// group the owner belongs to.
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
    `${user.id}:note-shares:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const note = await prisma.note.findFirst({
    where: { id: params.id, userId: user.id },
    select: { id: true },
  })
  if (!note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = ShareBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data

  if (body.recipientEmail) {
    const email = body.recipientEmail.trim().toLowerCase()
    if (email === user.email.toLowerCase()) {
      return NextResponse.json(
        { error: "You can't share a note with yourself" },
        { status: 400 }
      )
    }
    const recipient = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    })
    // Same membership oracle as friend requests — a distinguishable 404 lets a
    // signed-in student probe arbitrary addresses for Vespor accounts. Uniform
    // 202 whether or not the address is one of ours.
    if (!recipient) {
      return NextResponse.json({ ok: true }, { status: 202 })
    }
    try {
      const share = await prisma.noteShare.create({
        data: { noteId: params.id, recipientId: recipient.id },
      })
      return NextResponse.json(share, { status: 201 })
    } catch {
      return NextResponse.json(
        { error: "Already shared with that classmate" },
        { status: 409 }
      )
    }
  }

  // groupId path — the owner must be a member of the group they're sharing into.
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId: body.groupId as string, userId: user.id } },
    select: { id: true },
  })
  if (!membership) {
    return NextResponse.json({ error: "You're not a member of that group" }, { status: 403 })
  }
  try {
    const share = await prisma.noteShare.create({
      data: { noteId: params.id, groupId: body.groupId },
    })
    return NextResponse.json(share, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: "Already shared with that group" },
      { status: 409 }
    )
  }
}
