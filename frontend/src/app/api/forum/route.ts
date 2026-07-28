import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/rate-limit"

// GET /api/forum?subjectId=&universityId= — browse Q&A posts. Defaults to the
// caller's own university (like /api/community) so a student's default view
// is their own campus, not a firehose of every university at once.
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
    `${user.id}:forum:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const url = new URL(req.url)
  const subjectId = url.searchParams.get("subjectId")?.slice(0, 100) || undefined
  let universityId =
    url.searchParams.get("universityId")?.slice(0, 100) || undefined

  if (universityId === undefined) {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { universityId: true },
    })
    universityId = profile?.universityId ?? undefined
  }

  const posts = await prisma.forumPost.findMany({
    where: {
      ...(subjectId ? { subjectId } : {}),
      ...(universityId ? { universityId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      author: { select: { name: true } },
      subject: { select: { name: true } },
      _count: { select: { replies: true } },
    },
  })

  return NextResponse.json(
    posts.map((p) => ({
      id: p.id,
      title: p.title,
      body: p.body,
      votes: p.votes,
      createdAt: p.createdAt,
      author: p.author?.name ?? "A student",
      subject: p.subject?.name ?? null,
      replyCount: p._count.replies,
      mine: p.authorId === user.id,
    }))
  )
}

// .strict() rejects any field not listed here.
const PostBody = z
  .object({
    title: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(5000),
    subjectId: z.string().trim().max(100).optional(),
  })
  .strict()

// POST /api/forum — ask a question. universityId auto-set from the author's profile.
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
    `${user.id}:forum:write`,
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
  const parsed = PostBody.safeParse(raw)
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

  const post = await prisma.forumPost.create({
    data: {
      authorId: user.id,
      title: body.title,
      body: body.body,
      subjectId: body.subjectId || null,
      universityId: profile?.universityId ?? null,
    },
  })
  return NextResponse.json(post, { status: 201 })
}
